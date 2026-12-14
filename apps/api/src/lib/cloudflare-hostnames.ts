/**
 * Cloudflare for SaaS "Custom Hostnames" client. Replaces attaching customer
 * domains to a hosting provider: each customer domain is a custom hostname on
 * our zone (abtme.nyc) whose CNAME points at the fallback origin.
 *
 * Plain `fetch` so it runs in the Worker. Env vars:
 *   CLOUDFLARE_API_TOKEN       token with "SSL and Certificates: Edit" on the zone
 *   CLOUDFLARE_ZONE_ID         zone id of abtme.nyc
 *   CLOUDFLARE_FALLBACK_ORIGIN hostname under the zone customers CNAME to
 */

export type HostnameStatus = 'PENDING' | 'ACTIVE' | 'ERROR';

export interface DnsRecord {
  type: 'CNAME' | 'TXT';
  name: string;
  value: string;
  purpose: 'traffic' | 'ownership' | 'certificate';
}

export interface CustomHostname {
  /** Cloudflare custom hostname id, stored so we can GET/DELETE later. */
  id: string;
  hostname: string;
  /** Hostname (`status`) + TLS (`ssl.status`) + ownership collapsed to one. */
  status: HostnameStatus;
  /** Raw Cloudflare hostname status, e.g. pending / active / blocked. */
  hostnameStatus: string;
  /** Raw TLS certificate status, e.g. pending_validation / active. */
  sslStatus: string | null;
  /** Whether the ownership TXT/HTTP check has passed. */
  ownershipVerified: boolean;
  /** CNAME target the customer must point their domain at. */
  cnameTarget: string;
  /** Every DNS record the customer may need to create. */
  records: DnsRecord[];
  errors: string[];
}

export type CloudflareErrorCode =
  | 'NOT_CONFIGURED'
  | 'INVALID_HOSTNAME'
  | 'HOSTNAME_TAKEN'
  | 'NOT_FOUND'
  | 'RATE_LIMITED'
  | 'AUTH'
  | 'UPSTREAM';

export class CloudflareHostnameError extends Error {
  constructor(
    public readonly code: CloudflareErrorCode,
    message: string,
    public readonly httpStatus: number,
    public readonly cloudflareCodes: number[] = []
  ) {
    super(message);
    this.name = 'CloudflareHostnameError';
  }
}

export interface CloudflareHostnameConfig {
  apiToken: string;
  zoneId: string;
  fallbackOrigin: string;
}

export function getCloudflareHostnameConfig(
  env: Record<string, string | undefined> = process.env
): CloudflareHostnameConfig | null {
  const apiToken = env.CLOUDFLARE_API_TOKEN;
  const zoneId = env.CLOUDFLARE_ZONE_ID;
  const fallbackOrigin = env.CLOUDFLARE_FALLBACK_ORIGIN;
  if (!apiToken || !zoneId || !fallbackOrigin) return null;
  return { apiToken, zoneId, fallbackOrigin };
}

const API_BASE = 'https://api.cloudflare.com/client/v4';

interface CfError {
  code?: number;
  message?: string;
}

/** Map a Cloudflare failure to a stable, user-presentable error. */
export function mapCloudflareError(
  httpStatus: number,
  errors: CfError[]
): CloudflareHostnameError {
  const codes = errors.flatMap((e) => (e.code ? [e.code] : []));
  const text = errors.map((e) => e.message ?? '').join('; ');
  const lower = text.toLowerCase();

  if (
    codes.includes(1406) ||
    httpStatus === 409 ||
    lower.includes('duplicate')
  ) {
    return new CloudflareHostnameError(
      'HOSTNAME_TAKEN',
      'This domain is already connected to another site.',
      409,
      codes
    );
  }
  if (httpStatus === 404) {
    return new CloudflareHostnameError(
      'NOT_FOUND',
      'Custom hostname not found.',
      404,
      codes
    );
  }
  if (httpStatus === 429) {
    return new CloudflareHostnameError(
      'RATE_LIMITED',
      'Too many requests. Try again shortly.',
      429,
      codes
    );
  }
  if (httpStatus === 401 || httpStatus === 403) {
    // Our credentials are wrong; not the user's problem, so don't leak detail.
    return new CloudflareHostnameError(
      'AUTH',
      "We couldn't connect this domain. Try again later.",
      502,
      codes
    );
  }
  if (httpStatus === 400) {
    return new CloudflareHostnameError(
      'INVALID_HOSTNAME',
      "That doesn't look like a valid domain.",
      400,
      codes
    );
  }
  return new CloudflareHostnameError(
    'UPSTREAM',
    "We couldn't connect this domain. Try again or contact support.",
    502,
    codes
  );
}

interface CfValidationRecord {
  txt_name?: string;
  txt_value?: string;
  cname?: string;
  cname_target?: string;
}

interface CfHostname {
  id: string;
  hostname: string;
  status: string;
  ssl?: {
    status?: string;
    validation_records?: CfValidationRecord[];
    validation_errors?: { message?: string }[];
  };
  ownership_verification?: { type?: string; name?: string; value?: string };
  verification_errors?: string[];
}

export function toCustomHostname(
  raw: CfHostname,
  fallbackOrigin: string
): CustomHostname {
  const sslStatus = raw.ssl?.status ?? null;
  const records: DnsRecord[] = [
    {
      type: 'CNAME',
      name: raw.hostname,
      value: fallbackOrigin,
      purpose: 'traffic',
    },
  ];

  const ov = raw.ownership_verification;
  const ownershipPending = !!ov?.name && !!ov.value;
  if (ownershipPending && raw.status !== 'active') {
    records.push({
      type: 'TXT',
      name: ov.name as string,
      value: ov.value as string,
      purpose: 'ownership',
    });
  }
  for (const v of raw.ssl?.validation_records ?? []) {
    if (v.txt_name && v.txt_value) {
      records.push({
        type: 'TXT',
        name: v.txt_name,
        value: v.txt_value,
        purpose: 'certificate',
      });
    }
  }

  const errors = [
    ...(raw.verification_errors ?? []),
    ...(raw.ssl?.validation_errors ?? []).flatMap((e) =>
      e.message ? [e.message] : []
    ),
  ];

  const hostnameStatus = raw.status;
  let status: HostnameStatus = 'PENDING';
  if (hostnameStatus === 'active' && sslStatus === 'active') status = 'ACTIVE';
  else if (
    ['blocked', 'deleted', 'moved'].includes(hostnameStatus) ||
    ['validation_timed_out', 'timed_out_initializing', 'deleted'].includes(
      sslStatus ?? ''
    )
  )
    status = 'ERROR';

  return {
    id: raw.id,
    hostname: raw.hostname,
    status,
    hostnameStatus,
    sslStatus,
    ownershipVerified: hostnameStatus === 'active' || !ownershipPending,
    cnameTarget: fallbackOrigin,
    records,
    errors,
  };
}

export interface CloudflareHostnames {
  create(hostname: string): Promise<CustomHostname>;
  get(id: string): Promise<CustomHostname>;
  remove(id: string): Promise<void>;
}

export function createCloudflareHostnames(
  config: CloudflareHostnameConfig,
  fetchImpl: typeof fetch = fetch
): CloudflareHostnames {
  const base = `${API_BASE}/zones/${config.zoneId}/custom_hostnames`;

  async function call(
    path: string,
    init: RequestInit & { allow404?: boolean } = {}
  ): Promise<CfHostname | null> {
    let res: Response;
    try {
      res = await fetchImpl(`${base}${path}`, {
        ...init,
        headers: {
          Authorization: `Bearer ${config.apiToken}`,
          'Content-Type': 'application/json',
        },
      });
    } catch {
      throw new CloudflareHostnameError(
        'UPSTREAM',
        "We couldn't connect this domain. Try again or contact support.",
        502
      );
    }

    let body: {
      success?: boolean;
      errors?: CfError[];
      result?: CfHostname;
    } | null = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }

    if (!res.ok || body?.success === false) {
      if (res.status === 404 && init.allow404) return null;
      throw mapCloudflareError(res.status, body?.errors ?? []);
    }
    return body?.result ?? null;
  }

  return {
    async create(hostname) {
      const result = await call('', {
        method: 'POST',
        body: JSON.stringify({
          hostname,
          ssl: { method: 'http', type: 'dv' },
        }),
      });
      if (!result) throw mapCloudflareError(502, []);
      return toCustomHostname(result, config.fallbackOrigin);
    },
    async get(id) {
      const result = await call(`/${encodeURIComponent(id)}`);
      if (!result) throw mapCloudflareError(404, []);
      return toCustomHostname(result, config.fallbackOrigin);
    },
    async remove(id) {
      // Already gone counts as removed.
      await call(`/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        allow404: true,
      });
    },
  };
}
