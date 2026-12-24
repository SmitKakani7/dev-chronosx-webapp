import Blog from '@/rendering/blog';
import { getLearningHubPosts } from '@/services/learningHubService';
import { getLearningHubPath } from '@/lib/learningHubPaths';

export const metadata = {
  title: 'Blog',
  description: 'Read the latest news, updates, and articles from Lunar Wolf about AI trading, crypto, and market strategies.',
  alternates: { canonical: '/blog' },
};

export default async function BlogPage({ searchParams }) {
  const [params, blogPath] = await Promise.all([searchParams, getLearningHubPath()]);
  const requestedPage = Number(typeof params?.page === 'string' ? params.page : 1);
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
  const category = typeof params?.category === 'string' ? params.category : '';

  let listing;
  try {
    listing = await getLearningHubPosts(page, category);
  } catch (error) {
    console.error('Failed to load the Learning Hub:', error.message);
    return <Blog page={page} category={category} unavailable />;
  }

  return <Blog {...listing} page={page} category={category} blogPath={blogPath} />;
}
