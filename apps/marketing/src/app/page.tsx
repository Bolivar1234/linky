import { FrequentlyAskedQuestions } from '@/components/landing-page/Faq';
import {
  BlocksSection,
  BoroughBand,
  HowItWorksNyc,
  MadeForSection,
  NycCta,
  NycHero,
  WhyNycSection,
} from '@/components/landing-page/nyc/sections';
import { MarketingContainer } from '@/components/marketing-container';
import { MinimalHeading } from '@/components/minimal-heading';
import { SITE_DESCRIPTION } from '@/lib/seo-metadata';
import { BRAND_NAME, BRAND_URL } from '@trylinky/common';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  alternates: { canonical: BRAND_URL },
  openGraph: {
    type: 'website',
    url: BRAND_URL,
    siteName: BRAND_NAME,
    title: `${BRAND_NAME} - About me, made in New York.`,
    description: SITE_DESCRIPTION,
    images: [{ url: `${BRAND_URL}/assets/og.png` }],
  },
};

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      <NycHero />
      <BoroughBand />
      <BlocksSection />
      <WhyNycSection />
      <MadeForSection />
      <HowItWorksNyc />

      <section className="border-t border-zinc-950/5 bg-white py-20 md:py-28">
        <MarketingContainer>
          <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-12">
            <MinimalHeading
              eyebrow="FAQ"
              heading="Questions from the stoop"
            />
            <div className="flex w-full flex-1 flex-col items-start gap-4">
              <FrequentlyAskedQuestions questionSet="landing-page" />
              <Link
                href="/i/learn"
                className="text-sm font-medium text-zinc-500 hover:text-zinc-900"
              >
                View more →
              </Link>
            </div>
          </div>
        </MarketingContainer>
      </section>

      <NycCta />
    </div>
  );
}
