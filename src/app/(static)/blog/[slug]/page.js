import { notFound } from 'next/navigation';
import BlogDetails from '@/rendering/blogDetails';
import { getLearningHubArticle } from '@/services/learningHubService';
import { getLearningHubPath } from '@/lib/learningHubPaths';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const { post } = await getLearningHubArticle(slug);
    if (post) {
      return {
        title: post.title,
        description: post.description,
        alternates: { canonical: `/blog/${encodeURIComponent(post.slug)}` },
      };
    }
  } catch (error) {
    console.error('Failed to load Learning Hub metadata:', error.message);
  }

  return { title: 'Blog Post' };
}

export default async function BlogDetailPage({ params }) {
  const { slug } = await params;
  let article;
  try {
    article = await getLearningHubArticle(slug);
  } catch (error) {
    console.error('Failed to load the Learning Hub article:', error.message);
    return <p className="container-lg">The article is temporarily unavailable.</p>;
  }

  if (!article.post) notFound();
  return <BlogDetails {...article} blogPath={await getLearningHubPath()} />;
}
