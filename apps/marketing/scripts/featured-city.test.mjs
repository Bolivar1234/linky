import { listingWindow } from '../src/app/explore/listing-window.ts';
import { refreshOnReturn } from '../src/app/explore/refresh-on-return.ts';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Resolve the Next.js alias while exercising the actual server fetch helper.
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === './listing-window')
      return next('./listing-window.ts', context);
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
const { FeaturedLink } = await import('../src/app/explore/featured-link.ts');
hooks.deregister();
const pages = [
  {
    expiresAt: Date.now() + 300000,
    id: 'one',
    slug: 'studio',
    headerTitle: 'Art',
    headerDescription: 'Demo',
  },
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
  ['missing expiry', 'nyc', [{ id: 'one', slug: 'missing' }], 200],
  ['invalid expiry', 'nyc', [{ ...pages[0], expiresAt: 'never' }], 200],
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

test('a short grant expires ahead of routine refresh', () => {
  assert.deepEqual(listingWindow(1000, 6000, 1400), {
    hideAfter: 4600,
    checkAfter: 5000,
  });
});
test('visible results have a one-minute ceiling even with a slow clock', () => {
  assert.deepEqual(listingWindow(1000, 80000, 0), {
    hideAfter: 60000,
    checkAfter: 55000,
  });
});
test('a fast clock hides stale results without forcing a refresh loop', () => {
  assert.deepEqual(listingWindow(1000, 90000, 70000), {
    hideAfter: 0,
    checkAfter: 55000,
  });
});
test('past expiry offers no display time', () => {
  assert.equal(listingWindow(3000, 2000, 3000).hideAfter, 0);
});

test('a pending collection refresh preserves only the unexpired card within the display limit', () => {
  const checkedAt = 1000;
  const remaining = (now) =>
    [6000, 121000].map(
      (expiry) => listingWindow(checkedAt, expiry, now).hideAfter
    );
  assert.deepEqual(remaining(6000), [0, 55000]);
  assert.deepEqual(remaining(61000), [0, 0]);
});

for (const lifetime of [60000, 0, -1]) {
  test(`server HTML withholds an unarmed card (remaining ms: ${lifetime})`, () => {
    const checkedAt = Date.now();
    const html = renderToStaticMarkup(
      createElement(
        FeaturedLink,
        {
          checkedAt,
          expiresAt: checkedAt + lifetime,
          href: '/artist',
        },
        'Artist'
      )
    );
    assert.equal(html, '');
  });
}

test('directory search uses only visible fields, with accents and mixed-case handles', async () => {
  const { matchesListing } = await import('../src/app/explore/search.ts');
  const page = {
    id: 'hidden-id',
    slug: 'CasaNY',
    headerTitle: 'Café Alba',
    headerDescription: 'Live jazz in Astoria',
    expiresAt: 123,
  };
  assert.ok(matchesListing(page, '  cafe  JAZZ   @casany '));
  assert.ok(matchesListing(page, ' '));
  for (const term of ['hidden-id', '@alba', 'jazz brooklyn', '123', '.*'])
    assert.equal(matchesListing(page, term), false);
  assert.equal(
    matchesListing(
      { ...page, headerTitle: null, headerDescription: null },
      'null'
    ),
    false
  );
});
