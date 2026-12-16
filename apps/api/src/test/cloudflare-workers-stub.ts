/**
 * Node stand-in for the `cloudflare:workers` runtime module, which only exists
 * inside workerd. Aliased in vitest.config.ts; tests that care about
 * waitUntil mock this module with vi.mock.
 */
export function waitUntil(promise: Promise<unknown>): void {
  void promise;
}
