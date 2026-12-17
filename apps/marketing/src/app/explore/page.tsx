import { FeaturedGrid } from './featured-grid';
import { FeaturedLink } from './featured-link';
import { getFeaturedPages } from '@/actions/get-featured-pages';
import { MarketingContainer } from '@/components/marketing-container';
import { buildPageMetadata } from '@/lib/seo-metadata';

export const metadata = buildPageMetadata({
  title: 'Explore NYC | abtme.nyc',
  description:
    'Meet New Yorkers through the work they make and the places they love.',
  path: '/i/explore',
});

export default async function ExploreLandingPage() {
  const pages = await getFeaturedPages().catch(() => null);
  const checkedAt = Date.now();
  return (
    <section className="min-h-screen bg-[#faf6e9] pb-20 pt-28 text-zinc-950">
      <MarketingContainer>
        <p className="text-sm font-bold uppercase tracking-widest text-[#0049b8]">
          New York City
        </p>
        <h1 className="mt-3 text-5xl font-black tracking-tight sm:text-7xl">
          Meet your neighbors
        </h1>
        <p className="mt-4 max-w-xl text-xl">
          Follow a local artist, find a show or discover a new favorite spot
          through a New Yorker’s page.
        </p>
        <FeaturedGrid
          checkedAt={checkedAt}
          expiresAt={
            pages?.length
              ? Math.min(...pages.map((page) => page.expiresAt))
              : null
          }
        >
          {pages?.map((page) => (
            <FeaturedLink
              key={page.id}
              checkedAt={checkedAt}
              expiresAt={page.expiresAt}
              href={'/' + encodeURIComponent(page.slug)}
              className="border-2 border-black bg-white p-6 shadow-[4px_4px_0_black] [overflow-wrap:anywhere] hover:bg-yellow-50 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0049b8]"
            >
              <span className="font-semibold text-[#0049b8]">@{page.slug}</span>
              <h2 className="mt-3 text-2xl font-bold">{page.headerTitle}</h2>
              <p className="mt-2">{page.headerDescription}</p>
            </FeaturedLink>
          ))}
          {!pages && (
            <p role="status">
              The directory is temporarily unavailable. Please try again later.
            </p>
          )}
          {pages?.length === 0 && (
            <p className="my-auto text-lg">
              Our first collection is taking shape. Try the example, then share
              a place you love on your own page.
            </p>
          )}
          <a
            href="/queens_studio_demo"
            className="border-2 border-black bg-[#ffcb05] p-6 shadow-[4px_4px_0_black] hover:bg-yellow-300 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0049b8]"
          >
            <span className="text-sm font-bold uppercase">
              Demo profile · Queens
            </span>
            <h2 className="mt-3 text-2xl font-bold">Queens Studio ↗</h2>
            <p className="mt-2">Three museums for a day of art and film.</p>
          </a>
        </FeaturedGrid>
        <a
          className="inline-flex min-h-12 items-center bg-black px-6 py-4 font-bold text-white underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-[#0049b8]"
          href="/signup"
        >
          Create your page
        </a>
        <p className="mt-6 max-w-xl text-sm">
          Creating a page does not list it here.{' '}
          <a
            className="underline"
            href="mailto:hello@abtme.nyc?subject=NYC%20directory%20request"
          >
            Request a feature, report a page or ask to be removed.
          </a>
        </p>
      </MarketingContainer>
    </section>
  );
}
