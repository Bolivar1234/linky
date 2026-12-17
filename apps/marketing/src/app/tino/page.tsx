import { MarketingContainer } from '@/components/marketing-container';
import { buildPageMetadata } from '@/lib/seo-metadata';
import type { Metadata } from 'next';

// Keep old links useful without advertising an unapproved benefit.
export const metadata: Metadata = {
  ...buildPageMetadata({
    title: 'Promotion unavailable',
    description:
      'No promotion is available here. You can still create a standard abtme.nyc page.',
    path: '/i/tino',
  }),
  robots: { index: false },
};

export default function TinoPromoPage() {
  return (
    <MarketingContainer className="py-20 text-center md:py-32">
      <h1 className="text-3xl font-bold tracking-tight md:text-5xl">
        This promotion isn’t available
      </h1>
      <p className="mx-auto mt-5 max-w-md text-lg text-stone-700">
        You can still create a standard abtme.nyc page. Signing up here won’t
        enroll you in a promotion.
      </p>
      <a
        className="mt-8 inline-block bg-black px-6 py-4 font-semibold text-white underline-offset-4 hover:underline"
        href="/signup"
      >
        Create your page
      </a>
    </MarketingContainer>
  );
}
