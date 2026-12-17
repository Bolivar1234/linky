import { FrequentlyAskedQuestions } from '@/components/landing-page/Faq';
import { MarketingContainer } from '@/components/marketing-container';
import { MinimalHeading } from '@/components/minimal-heading';
import { HubConfetti } from '@/components/pseo/minimal-hub';
import { MinimalCta } from '@/components/pseo/pseo-minimal-cta';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { PricingTable, auth } from '@trylinky/common';
import { headers } from 'next/headers';

export const metadata = buildPageMetadata({
  title: 'abtme.nyc pricing - free, Premium, and Team plans',
  description:
    'abtme.nyc is free to start. Premium unlocks custom domains, unlimited pages and blocks, and analytics; Team adds shared pages and seats. Compare plans and pricing.',
  path: '/i/pricing',
});

export default async function PricingPage() {
  const headersList = await headers();

  // An unavailable session is different from a confirmed anonymous visitor.
  const session = await auth
    .getSession({
      fetchOptions: { headers: headersList, signal: AbortSignal.timeout(5000) },
    })
    .catch(() => null);
  const isLoggedIn = !session || session.error ? null : !!session.data?.session;

  return (
    <div className="min-h-screen bg-white">
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-zinc-950/5 bg-linear-to-b from-white to-[#F5F5F3] pt-32 pb-12 md:pt-40">
        <HubConfetti />
        <MarketingContainer>
          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
            <p className="flex items-center gap-2 text-sm font-medium text-zinc-500">
              <span className="inline-block h-px w-6 bg-zinc-300" />
              Pricing
            </p>
            <h1 className="mt-4 max-w-[30ch] text-5xl font-semibold tracking-tight text-zinc-900 text-balance lg:text-6xl">
              Start free. Upgrade when you grow.
            </h1>
            <p className="mt-5 max-w-[48ch] text-xl text-zinc-500 text-pretty">
              Every page starts on the free plan. Premium and Team add custom
              domains, analytics, and more when you need them.
            </p>
          </div>
        </MarketingContainer>
      </section>

      {/* Plans */}
      <section className="py-16 md:py-20">
        {isLoggedIn === null && (
          <p role="status" className="mb-6 text-center">
            We couldn’t check your account. To choose a plan,{' '}
            <a className="underline" href="/i/pricing">
              try again
            </a>
            .
          </p>
        )}
        <PricingTable isLoggedIn={isLoggedIn} showFree />
        <p className="mt-10 text-center text-sm text-zinc-400">
          No credit card to start · Cancel anytime · Your page stays live on
          every plan
        </p>
      </section>

      {/* FAQ */}
      <section className="border-t border-zinc-950/5 bg-white py-20 md:py-28">
        <MarketingContainer>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
            <MinimalHeading
              eyebrow="FAQ"
              heading="Frequently asked questions"
            />
            <div className="flex w-full flex-1 flex-col items-start gap-4">
              <FrequentlyAskedQuestions questionSet="pricing" />
            </div>
          </div>
        </MarketingContainer>
      </section>

      <MinimalCta
        headline="Try it free today"
        subtext="Claim your username now and upgrade whenever you need more - custom domains, analytics, and unlimited blocks."
      />
    </div>
  );
}
