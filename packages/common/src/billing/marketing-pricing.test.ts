import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';

const getSession = vi.hoisted(() => vi.fn());
// Mock the app's Next instance because pnpm resolves a different peer set here.
vi.mock('../../../../apps/marketing/node_modules/next/headers.js', () => ({
  headers: async () => new Headers(),
}));
vi.mock('@trylinky/common', () => ({
  auth: { getSession },
  PricingTable: ({ isLoggedIn }: { isLoggedIn: boolean | null }) =>
    createElement('section', { 'data-login': String(isLoggedIn) }),
}));
vi.mock('@/lib/seo-metadata', () => ({ buildPageMetadata: () => ({}) }));
vi.mock('@/components/landing-page/Faq', () => ({
  FrequentlyAskedQuestions: () => null,
}));
vi.mock('@/components/marketing-container', () => ({
  MarketingContainer: () => null,
}));
vi.mock('@/components/minimal-heading', () => ({ MinimalHeading: () => null }));
vi.mock('@/components/pseo/minimal-hub', () => ({ HubConfetti: () => null }));
vi.mock('@/components/pseo/pseo-minimal-cta', () => ({
  MinimalCta: () => null,
}));

// Marketing has no test runner. Keep the app outside the common TS root.
async function renderPricing() {
  const path = '../../../../apps/marketing/src/app/pricing/page';
  const page = await import(/* @vite-ignore */ path);
  return renderToStaticMarkup(await page.default());
}
it.each(['timeout', 'service error'])(
  'keeps pricing readable after %s',
  async (failure) => {
    if (failure === 'timeout')
      getSession.mockRejectedValueOnce(new Error('timeout'));
    else
      getSession.mockResolvedValueOnce({ error: { status: 503 }, data: null });
    const html = await renderPricing();
    expect(html).toContain('data-login="null"');
    expect(html).toContain('href="/i/pricing"');
  }
);
it.each([true, false])(
  'preserves confirmed login state %s',
  async (signedIn) => {
    getSession.mockResolvedValueOnce({
      data: signedIn ? { session: { id: 'fixture' } } : null,
      error: null,
    });
    const html = await renderPricing();
    expect(html).toContain(`data-login="${signedIn}"`);
    expect(html).not.toContain('try again');
  }
);
