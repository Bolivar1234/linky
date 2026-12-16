import { InternalApi } from './internal-api';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// LINKY-12: the editor decides whether a block add or layout save worked by
// checking `response.error`. Any failed request must therefore come back with
// `error` set, whatever the API put in the body, or the save fails silently.

const fetchMock = vi.fn();

function respond(status: number, body: string, contentType = 'text/plain') {
  fetchMock.mockResolvedValueOnce(
    new Response(body, { status, headers: { 'content-type': contentType } })
  );
}

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  fetchMock.mockReset();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('InternalApi.post save failures', () => {
  it('reports a plain-text 401 (the Worker before this fix) as an error', async () => {
    respond(401, 'Unauthorized');

    const res = await InternalApi.post('/blocks/add', { block: {} });

    expect(res.error).toMatchObject({ status: 401 });
    expect(res.error.message).toMatch(/sign in/i);
    expect(console.error).toHaveBeenCalledWith(
      expect.stringContaining('POST /blocks/add failed with HTTP 401'),
      expect.anything()
    );
  });

  it('reports a plain-text 500 as an error', async () => {
    respond(500, 'Internal Server Error');

    const res = await InternalApi.post('/pages/p1/layout', { newLayout: {} });

    expect(res.error).toMatchObject({ status: 500 });
  });

  it('reports an empty-body 403 as an error', async () => {
    respond(403, '{}', 'application/json');

    const res = await InternalApi.post('/pages/p1/layout', { newLayout: {} });

    expect(res.error).toMatchObject({ status: 403 });
  });

  it("reports the validator's { success: false, errors } 400 as an error", async () => {
    respond(
      400,
      JSON.stringify({ success: false, errors: [{ message: 'bad' }] }),
      'application/json'
    );

    const res = await InternalApi.post('/blocks/add', {});

    expect(res.error).toMatchObject({ status: 400 });
    expect(res.errors).toEqual([{ message: 'bad' }]);
  });

  it("keeps the API's own error message and fields", async () => {
    respond(
      400,
      JSON.stringify({ error: { message: 'Page not found', field: 'slug' } }),
      'application/json'
    );

    const res = await InternalApi.post('/blocks/add', {});

    expect(res.error).toEqual({
      message: 'Page not found',
      field: 'slug',
      status: 400,
    });
  });

  it('reports a request that never reached the API (CORS, DNS) as an error', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    const res = await InternalApi.post('/blocks/add', {});

    expect(res.error).toMatchObject({ status: 0 });
    expect(console.error).toHaveBeenCalled();
  });

  it('returns the body untouched on success', async () => {
    respond(
      200,
      JSON.stringify({ data: { block: { id: 'b1' } } }),
      'application/json'
    );

    const res = await InternalApi.post('/blocks/add', {});

    expect(res).toEqual({ data: { block: { id: 'b1' } } });
    expect(console.error).not.toHaveBeenCalled();
  });
});

describe('InternalApi.get', () => {
  it('still rethrows network failures', async () => {
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));

    await expect(InternalApi.get('/pages/x')).rejects.toThrow(
      'Failed to fetch'
    );
  });
});
