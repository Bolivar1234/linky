import { beforeAll, expect, it, vi } from 'vitest';

const { lookup, retry, form } = vi.hoisted(() => ({
  lookup: vi.fn(),
  retry: () => null,
  form: () => null,
}));
vi.mock('../../../../apps/frontend/app/lib/auth', () => ({
  getSession: lookup,
}));
vi.mock('next/headers', () => ({ headers: async () => new Headers() }));
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw new Error('redirect ' + to);
  },
}));
vi.mock('@trylinky/common', () => import('./redirect'));
vi.mock('../../../../apps/frontend/app/login/login-page-form', () => ({
  SessionRetry: retry,
  LoginPageForm: form,
}));

let render: () => Promise<{ type: unknown }>;
beforeAll(async () => {
  // Keep frontend sources outside the common package's TypeScript root.
  const path = '../../../../apps/frontend/app/login/login-gate';
  const { LoginGate } = await import(/* @vite-ignore */ path);
  render = () =>
    LoginGate({ searchParams: Promise.resolve({ redirectTo: '/new' }) });
});

it('offers retry on disconnect, then shows the form after recovery', async () => {
  lookup
    .mockRejectedValueOnce(new TypeError('offline'))
    .mockResolvedValueOnce({ data: null });
  expect((await render()).type).toBe(retry);
  expect((await render()).type).toBe(form);
});
it('offers retry for an unavailable session service', async () => {
  lookup.mockResolvedValueOnce({ error: { status: 503 } });
  expect((await render()).type).toBe(retry);
});
it('preserves the signed-in destination after retry', async () => {
  lookup.mockResolvedValueOnce({ data: { user: { id: 'fixture' } } });
  await expect(render()).rejects.toThrow('redirect /new');
});

it('bounds the session wait and lets the user retry after an abort', async () => {
  lookup.mockRejectedValueOnce(new DOMException('timeout', 'AbortError'));
  expect((await render()).type).toBe(retry);
  expect(lookup).toHaveBeenLastCalledWith({
    fetchOptions: { headers: expect.any(Headers), timeout: 8000 },
  });
});
