import { revalidatePageCache } from './revalidate';
import { waitUntil } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('cloudflare:workers', () => ({ waitUntil: vi.fn() }));

describe('revalidatePageCache', () => {
  const originalBaseUrl = process.env.NEXT_PUBLIC_BASE_URL;

  beforeEach(() => {
    process.env.NEXT_PUBLIC_BASE_URL = 'https://frontend.test';
    vi.mocked(waitUntil).mockClear();
  });

  afterEach(() => {
    process.env.NEXT_PUBLIC_BASE_URL = originalBaseUrl;
  });

  // Every caller fires this with `void` and returns its response straight
  // away. On Workers a subrequest still pending at that point is cancelled
  // unless it is handed to waitUntil, so the public page kept serving the
  // pre-edit content for its whole cache lifetime.
  it('keeps the revalidate request alive past the response via waitUntil', async () => {
    let finishFetch!: (res: Response) => void;
    const fetchMock = vi.fn(
      () => new Promise<Response>((resolve) => (finishFetch = resolve))
    );
    vi.stubGlobal('fetch', fetchMock);

    const pending = revalidatePageCache(['page-id-abc']);

    expect(waitUntil).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      'https://frontend.test/api/revalidate',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tags: ['page-id-abc'] }),
      })
    );

    finishFetch(new Response(null, { status: 204 }));
    await pending;
    await expect(
      vi.mocked(waitUntil).mock.calls[0]![0]
    ).resolves.toBeUndefined();
  });

  it('does nothing without a frontend URL or tags', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await revalidatePageCache([]);
    delete process.env.NEXT_PUBLIC_BASE_URL;
    await revalidatePageCache(['page-id-abc']);

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
