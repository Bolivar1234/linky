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

describe('confirming an uncertain block add', () => {
  const block = { id: 'new-id', type: 'content' };
  const add = () =>
    InternalApi.addBlock('page-1', { pageSlug: 'studio', block });
  const owned = { currentUserIsOwner: true, blocks: [block] };
  it.each([0, 502])(
    'confirms a committed insert after status %i without a second write',
    async (status) => {
      if (status) respond(status, 'Bad gateway');
      else fetchMock.mockRejectedValueOnce(new Error('offline'));
      respond(200, JSON.stringify(owned));
      expect(await add()).toEqual({ data: { block } });
      expect(fetchMock.mock.calls.map(([, opts]) => opts.method)).toEqual([
        'POST',
        'GET',
      ]);
      expect(fetchMock.mock.calls[1][0]).toMatch(/\/pages\/page-1\/blocks$/);
    }
  );
  it.each([401, 402, 403, 400, 429])(
    'keeps a definite rejection %i',
    async (status) => {
      respond(status, 'No');
      expect((await add()).error.status).toBe(status);
      expect(fetchMock).toHaveBeenCalledTimes(1);
    }
  );
  it.each([
    { ...owned, currentUserIsOwner: false },
    { ...owned, blocks: [] },
    { ...owned, blocks: [{ ...block, type: 'header' }] },
    { ...owned, blocks: [{ ...block, id: 'other' }] },
    { ...owned, error: { message: 'failed' } },
  ])('rejects an unconfirmed read %#', async (body) => {
    respond(503, 'Unavailable');
    respond(200, JSON.stringify(body));
    expect((await add()).error.status).toBe(503);
  });
  it('keeps the original network failure if the read fails too', async () => {
    fetchMock
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce(new Error('offline'));
    expect((await add()).error.status).toBe(0);
  });
  it.each([0, 504])(
    'warns before a manual retry when the insert may still commit (%i)',
    async (status) => {
      if (status) respond(status, 'Gateway timeout');
      else fetchMock.mockRejectedValueOnce(new Error('offline'));
      respond(200, JSON.stringify({ ...owned, blocks: [] }));
      expect((await add()).error).toMatchObject({
        status,
        code: 'BLOCK_ADD_UNCONFIRMED',
        message: expect.stringContaining('Pause editing and contact support'),
      });
      expect(fetchMock).toHaveBeenCalledTimes(2);
    }
  );
  it('does not read back a normal success', async () => {
    respond(200, JSON.stringify({ data: { block } }));
    expect(await add()).toEqual({ data: { block } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('lost page creation receipts', () => {
  const input = { slug: 'queens_studio', themeId: 'theme' };
  it.each([0, 502, 200])(
    'checks the team once for a missing receipt (%i)',
    async (status) => {
      if (status === 0)
        fetchMock.mockRejectedValueOnce(new TypeError('offline'));
      else respond(status, '');
      respond(200, JSON.stringify([{ id: 'found', slug: input.slug }]));
      expect(await InternalApi.publishPage(input)).toEqual({
        slug: input.slug,
        recovered: true,
      });
      expect(fetchMock.mock.calls.map(([, options]) => options.method)).toEqual(
        ['POST', 'GET']
      );
      expect(fetchMock.mock.calls[1][0]).toMatch(/\/pages\/me$/);
    }
  );
  it.each(['[]', '{}', '[{"id":"other","slug":"different"}]'])(
    'never infers success from %s',
    async (body) => {
      respond(503, '');
      respond(200, body);
      expect((await InternalApi.publishPage(input)).error).toBeDefined();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    }
  );
  it('preserves a definite handle rejection without a second request', async () => {
    respond(
      400,
      JSON.stringify({ error: { field: 'pageSlug', message: 'Taken' } })
    );
    expect((await InternalApi.publishPage(input)).error.field).toBe('pageSlug');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
