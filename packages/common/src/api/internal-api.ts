'use client';

import { UPGRADE_REQUIRED, type UpgradeRequiredError } from '../billing/plans';

/**
 * Client for public, session-free endpoints reachable from published pages.
 *
 * Published pages run on user custom domains, which are not trusted origins
 * and so receive CORS without `Access-Control-Allow-Credentials`. Requests
 * must omit credentials or the browser will reject the response. See
 * `publicApiFetcher` for the read-side equivalent.
 */
export class PublicApi {
  static async post(path: string, body?: any) {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
        method: 'POST',
        headers: {
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        credentials: 'omit',
        body: body ? JSON.stringify(body) : undefined,
      });

      if (res.ok) {
        return res.json();
      }

      return {
        success: false,
      };
    } catch {
      return {
        success: false,
      };
    }
  }
}

type UpgradeRequiredListener = (error: UpgradeRequiredError) => void;

let upgradeRequiredListener: UpgradeRequiredListener | null = null;

export type InternalApiError = {
  message: string;
  /** HTTP status, or 0 when the request never got a response. */
  status: number;
  code?: string;
  field?: string;
};

function messageForStatus(status: number): string {
  if (status === 401) {
    return 'Your session has expired. Sign in again and retry.';
  }
  if (status === 403) {
    return "You don't have permission to change this page.";
  }
  if (status >= 500) {
    return 'The server could not save your change. Please try again.';
  }
  return `The request failed (HTTP ${status}).`;
}

async function parse(res: Response, method: string, path: string) {
  let body: any;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }

  if (res.ok) {
    return body ?? { success: false };
  }

  if (
    res.status === 402 &&
    body?.error?.code === UPGRADE_REQUIRED &&
    upgradeRequiredListener
  ) {
    upgradeRequiredListener(body.error);
  }

  // Every non-2xx resolves with `error` set, whatever the API put in the
  // body. A plain-text 401, an empty `{}` 403 or a validator's
  // `{ success: false, errors }` used to come back without `error`, so
  // callers that check `response.error` carried on as if the save worked.
  const error: InternalApiError = {
    ...(body?.error && typeof body.error === 'object' ? body.error : {}),
    message:
      (typeof body?.error?.message === 'string' && body.error.message) ||
      messageForStatus(res.status),
    status: res.status,
  };

  console.error(
    `[InternalApi] ${method} ${path} failed with HTTP ${res.status}`,
    body ?? ''
  );

  return {
    ...(body && typeof body === 'object' ? body : {}),
    success: false,
    error,
  };
}

async function request(
  method: string,
  path: string,
  body?: any,
  opts: { rethrow?: boolean } = {}
) {
  let res: Response;
  try {
    res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      credentials: 'include',
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (networkError) {
    if (opts.rethrow) {
      throw networkError;
    }
    // CORS rejections, DNS failures and an unreachable API all land here.
    console.error(
      `[InternalApi] ${method} ${path} did not reach the API`,
      networkError
    );
    const error: InternalApiError = {
      message:
        "We couldn't reach the server. Check your connection and try again.",
      status: 0,
    };
    return { success: false, error };
  }

  return parse(res, method, path);
}

/**
 * Session-bearing client for the editor. Unlike PublicApi it returns the
 * parsed body for every status so callers can read `error.message`,
 * `error.field` and `error.code`. Any non-2xx response, and (for `post` and
 * `put`) a request that never reached the API, resolves with
 * `error: { message, status }` set even when the body carried none, and is
 * logged to the console with its status. A 402 UPGRADE_REQUIRED is also handed to
 * the registered listener (the UpgradeDialog provider) so gates need no
 * bespoke handling at each call site. `get` and `delete` rethrow network
 * failures, as they always did, so callers like the slug-availability check
 * can tell an outage from a negative answer; `post` and `put` resolve to
 * `{ success: false }` instead.
 */
export class InternalApi {
  static setUpgradeRequiredListener(listener: UpgradeRequiredListener | null) {
    upgradeRequiredListener = listener;
  }

  static post(path: string, body?: any) {
    return request('POST', path, body);
  }

  // A missing receipt can follow a committed insert. Check the signed-in
  // team's pages once. A matching handle is safe to open, but it doesn't
  // prove this request created the page. Never replay a write here.
  static async publishPage(input: { slug: string; themeId: string }) {
    const result = await InternalApi.post('/pages', input);
    if (!result?.error && result?.slug === input.slug) return result;
    const status = result?.error?.status;
    if (result?.error && status !== 0 && !(status >= 500 && status < 600))
      return result;
    try {
      const pages = await InternalApi.get('/pages/me');
      if (
        Array.isArray(pages) &&
        pages.some(
          (p) => typeof p?.id === 'string' && p.id && p.slug === input.slug
        )
      ) {
        return { slug: input.slug, recovered: true };
      }
    } catch {
      // A separate read can fail or arrive before the write commits.
    }
    return {
      error: {
        message: "We couldn't confirm publication",
        label:
          'Check your pages before trying again. Your request may have succeeded.',
      },
    };
  }

  // A dropped response can follow a committed insert. Never repeat the POST.
  static async addBlock(
    pageId: string,
    input: {
      pageSlug: string | string[] | undefined;
      block: { id: string; type: string };
    }
  ) {
    const result = await InternalApi.post('/blocks/add', input);
    const status = result?.error?.status;
    if (status !== 0 && !(status >= 500 && status < 600)) return result;

    try {
      const page = await InternalApi.get(
        '/pages/' + encodeURIComponent(pageId) + '/blocks'
      );
      if (
        !page?.error &&
        page?.currentUserIsOwner === true &&
        Array.isArray(page.blocks)
      ) {
        const block = page.blocks.find(
          (b: { id: string; type: string }) =>
            b?.id === input.block.id && b.type === input.block.type
        );
        if (block) return { data: { block } };
      }
    } catch {
      // Keep the original save error if the confirmation read also fails.
    }
    // The original transaction can still commit after the confirmation read.
    return {
      ...result,
      error: {
        ...result.error,
        code: 'BLOCK_ADD_UNCONFIRMED',
        message:
          'This block may appear later. Pause editing and contact support before trying again.',
      },
    };
  }

  static put(path: string, body?: any) {
    return request('PUT', path, body);
  }

  static get(path: string, body?: any) {
    return request('GET', path, body, { rethrow: true });
  }

  static delete(path: string, body?: any) {
    return request('DELETE', path, body, { rethrow: true });
  }
}
