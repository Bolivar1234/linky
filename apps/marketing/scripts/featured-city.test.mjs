import { refreshOnReturn } from '../src/app/explore/refresh-on-return.ts';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// Resolve the Next.js alias while exercising the actual server fetch helper.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === '@/lib/api-server')
      return {
        shortCircuit: true,
        url: new URL('../src/lib/api-server.ts', import.meta.url).href,
      };
    return next(specifier, context);
  },
});
const { getFeaturedPages } =
  await import('../src/actions/get-featured-pages.ts');
hooks.deregister();
const pages = [
  { id: 'one', slug: 'studio', headerTitle: 'Art', headerDescription: 'Demo' },
];
function fixture(t, city, body = pages, status = 200) {
  const headers = city ? { 'X-Featured-City': city } : {};
  return t.mock.method(globalThis, 'fetch', async () =>
    Response.json(body, { headers, status })
  );
}
test('Explore asks for NYC without caching', async (t) => {
  const fetch = fixture(t, 'nyc');
  assert.deepEqual(await getFeaturedPages(), pages);
  const [url, options] = fetch.mock.calls[0].arguments;
  assert.equal(new URL(url).search, '?city=nyc');
  assert.equal(options.cache, 'no-store');
});
test('empty NYC collection stays empty', async (t) => {
  fixture(t, 'nyc', []);
  assert.deepEqual(await getFeaturedPages(), []);
});
for (const [name, city, body, status] of [
  ['legacy global feed', null, pages, 200],
  ['wrong city', 'candidate', pages, 200],
  ['server failure', 'nyc', pages, 503],
  ['invalid payload', 'nyc', {}, 200],
  ['malformed entry', 'nyc', [null], 200],
]) {
  test('rejects ' + name + ' without global retry', async (t) => {
    const fetch = fixture(t, city, body, status);
    await assert.rejects(getFeaturedPages());
    assert.equal(fetch.mock.callCount(), 1);
  });
}

function lifecycle(hidden = false) {
  const doc = Object.assign(new EventTarget(), {
    hidden,
    visibilityState: hidden ? 'hidden' : 'visible',
  });
  const calls = [];
  const win = Object.assign(new EventTarget(), {
    location: { reload: () => calls.push('refresh') },
  });
  const cleanup = refreshOnReturn(doc, win, () => calls.push('hide'));
  function visibility(state) {
    doc.hidden = state === 'hidden';
    doc.visibilityState = state;
    doc.dispatchEvent(new Event('visibilitychange'));
  }
  function page(name, persisted = false) {
    win.dispatchEvent(Object.assign(new Event(name), { persisted }));
  }
  return { calls, visibility, page, cleanup };
}

test('ordinary show and unmounted listeners cannot trigger a reload', () => {
  const { calls, visibility, page, cleanup } = lifecycle();
  page('pageshow');
  page('pagehide', false);
  visibility('visible');
  cleanup();
  visibility('hidden');
  visibility('visible');
  page('pagehide', true);
  page('pageshow', true);
  assert.deepEqual(calls, []);
});
test('tab return hides the old grid and refreshes exactly once', () => {
  const { calls, visibility, page } = lifecycle();
  visibility('hidden');
  page('pagehide', true);
  page('pageshow', true);
  assert.deepEqual(calls, ['hide']);
  visibility('visible');
  page('pageshow', true);
  assert.deepEqual(calls, ['hide', 'refresh']);
});
test('persisted page events suffice without a visibility event', () => {
  const { calls, page } = lifecycle();
  page('pagehide', true);
  page('pageshow', true);
  assert.deepEqual(calls, ['hide', 'refresh']);
});
test('background hydration waits for visibility', () => {
  const { calls, visibility } = lifecycle(true);
  assert.deepEqual(calls, ['hide']);
  visibility('visible');
  assert.deepEqual(calls, ['hide', 'refresh']);
});
