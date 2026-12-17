import './blog.css';
import { BlogIndex } from '@/components/blog/blog-index';
import { getBlogPosts } from '@/lib/blog/posts';
import { buildPageMetadata } from '@/lib/seo-metadata';
import { Metadata } from 'next';

const baseMetadata = buildPageMetadata({
  title: 'Link in bio tips, guides and news | abtme.nyc blog',
  description:
    'Product updates, tutorials, and advice on getting more from your link in bio, from the abtme.nyc team.',
  path: '/i/blog',
});

export const metadata: Metadata = {
  ...baseMetadata,
  alternates: {
    ...baseMetadata.alternates,
    types: { 'application/rss+xml': 'https://abtme.nyc/i/blog/rss.xml' },
  },
};

export default async function ArticlesLandingPage() {
  const blogPosts = await getBlogPosts();

  return <BlogIndex posts={blogPosts} page={1} />;
}
