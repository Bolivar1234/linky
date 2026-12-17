import {
  CloudflareHostnameError,
  createCloudflareHostnames,
  getCloudflareHostnameConfig,
  mapCloudflareError,
} from './cloudflare-hostnames';
import { describe, expect, it, vi } from 'vitest';

const config = {
  apiToken: 'test-token',
  zoneId: 'zone123',
  fallbackOrigin: 'customers.abtme.nyc',
};

const cfResult = (over: Record<string, unknown> = {}) => ({
  id: 'ch_1',
  hostname: 'links.example.com',
  status: 'pending',
  ssl: { status: 'pending_validation', method: 'http', type: 'dv' },
  ownership_verification: {
    type: 'txt',
    name: '_cf-custom-hostname.links.example.com',
    value: 'abc-123',
  },
  ...over,
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

describe('getCloudflareHostnameConfig', () => {
  it('returns null when any variable is missing (-> 501 NOT_CONFIGURED)', () => {
    expect(getCloudflareHostnameConfig({})).toBeNull();
    expect(
      getCloudflareHostnameConfig({
        CLOUDFLARE_API_TOKEN: 't',
        CLOUDFLARE_ZONE_ID: 'z',
      })
    ).toBeNull();
  });

  it('returns the config when all three are set', () => {
    expect(
      getCloudflareHostnameConfig({
        CLOUDFLARE_API_TOKEN: 't',
        CLOUDFLARE_ZONE_ID: 'z',
        CLOUDFLARE_FALLBACK_ORIGIN: 'customers.abtme.nyc',
      })
    ).toEqual({
      apiToken: 't',
      zoneId: 'z',
      fallbackOrigin: 'customers.abtme.nyc',
    });
  });
});

describe('create', () => {
  it('POSTs http/dv and returns CNAME target, statuses and records', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(json({ success: true, result: cfResult() }));
    const cf = createCloudflareHostnames(config, fetchMock as never);

    const h = await cf.create('links.example.com');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      'https://api.cloudflare.com/client/v4/zones/zone123/custom_hostnames'
    );
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer test-token');
    expect(JSON.parse(init.body)).toEqual({
      hostname: 'links.example.com',
      ssl: { method: 'http', type: 'dv' },
    });

    expect(h.id).toBe('ch_1');
    expect(h.status).toBe('PENDING');
    expect(h.cnameTarget).toBe('customers.abtme.nyc');
    expect(h.sslStatus).toBe('pending_validation');
    expect(h.ownershipVerified).toBe(false);
    expect(h.records).toEqual([
      {
        type: 'CNAME',
        name: 'links.example.com',
        value: 'customers.abtme.nyc',
        purpose: 'traffic',
      },
      {
        type: 'TXT',
        name: '_cf-custom-hostname.links.example.com',
        value: 'abc-123',
        purpose: 'ownership',
      },
    ]);
  });
});

describe('get (status)', () => {
  it('GETs by id and reports ACTIVE when hostname and TLS are active', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      json({
        success: true,
        result: cfResult({ status: 'active', ssl: { status: 'active' } }),
      })
    );
    const cf = createCloudflareHostnames(config, fetchMock as never);

    const h = await cf.get('ch_1');

    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.cloudflare.com/client/v4/zones/zone123/custom_hostnames/ch_1'
    );
    expect(h.status).toBe('ACTIVE');
    expect(h.ownershipVerified).toBe(true);
    expect(h.records.map((r) => r.purpose)).toEqual(['traffic']);
  });

  it('stays PENDING when hostname is active but TLS is not', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      json({
        success: true,
        result: cfResult({
          status: 'active',
          ssl: { status: 'pending_issuance' },
        }),
      })
    );
    const h = await createCloudflareHostnames(config, fetchMock as never).get(
      'ch_1'
    );
    expect(h.status).toBe('PENDING');
  });

  it('reports ERROR with messages when validation timed out', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      json({
        success: true,
        result: cfResult({
          ssl: {
            status: 'validation_timed_out',
            validation_errors: [{ message: 'DCV failed' }],
          },
        }),
      })
    );
    const h = await createCloudflareHostnames(config, fetchMock as never).get(
      'ch_1'
    );
    expect(h.status).toBe('ERROR');
    expect(h.errors).toEqual(['DCV failed']);
  });
});

describe('remove', () => {
  it('DELETEs by id', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(json({ success: true, result: { id: 'ch_1' } }));
    await createCloudflareHostnames(config, fetchMock as never).remove('ch_1');
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toContain('/custom_hostnames/ch_1');
    expect(init.method).toBe('DELETE');
  });

  it('treats an already-deleted hostname (404) as success', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        json({ success: false, errors: [{ code: 1551, message: 'nf' }] }, 404)
      );
    await expect(
      createCloudflareHostnames(config, fetchMock as never).remove('ch_1')
    ).resolves.toBeUndefined();
  });
});

describe('error mapping', () => {
  it.each([
    [400, [{ code: 1400, message: 'bad hostname' }], 'INVALID_HOSTNAME', 400],
    [
      409,
      [{ code: 1406, message: 'Duplicate custom hostname found.' }],
      'HOSTNAME_TAKEN',
      409,
    ],
    [
      400,
      [{ code: 1406, message: 'Duplicate custom hostname found.' }],
      'HOSTNAME_TAKEN',
      409,
    ],
    [404, [], 'NOT_FOUND', 404],
    [429, [], 'RATE_LIMITED', 429],
    [403, [{ code: 10000, message: 'Authentication error' }], 'AUTH', 502],
    [500, [], 'UPSTREAM', 502],
  ])('maps %i %j to %s', (status, errors, code, outStatus) => {
    const e = mapCloudflareError(status, errors);
    expect(e).toBeInstanceOf(CloudflareHostnameError);
    expect(e.code).toBe(code);
    expect(e.httpStatus).toBe(outStatus);
  });

  it('does not leak Cloudflare auth detail to the user', () => {
    expect(
      mapCloudflareError(403, [{ code: 10000, message: 'secret detail' }])
        .message
    ).not.toContain('secret');
  });

  it('create surfaces a mapped error from a success:false body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      json(
        {
          success: false,
          errors: [{ code: 1406, message: 'Duplicate custom hostname found.' }],
        },
        409
      )
    );
    await expect(
      createCloudflareHostnames(config, fetchMock as never).create(
        'a.example.com'
      )
    ).rejects.toMatchObject({ code: 'HOSTNAME_TAKEN' });
  });

  it('maps a network failure to UPSTREAM', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('boom'));
    await expect(
      createCloudflareHostnames(config, fetchMock as never).get('ch_1')
    ).rejects.toMatchObject({ code: 'UPSTREAM' });
  });
});
