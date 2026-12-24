'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import BlogPagination from '@/components/blogPagination';
import BlogEmptyState from '../blogEmptyState';
import styles from './exploreBlog.module.scss';

const dateFormat = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

function formatDate(value) {
  const date = new Date(value);
  return value && Number.isFinite(date.getTime()) ? dateFormat.format(date) : '';
}

export default function ExploreBlog({ posts, categories, category, page, pageCount, blogPath, hasFeatured }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isCaughtUp = hasFeatured && posts.length === 0;

  function navigate(nextPage, nextCategory) {
    const params = new URLSearchParams(searchParams.toString());
    params.set('page', String(nextPage));
    if (nextCategory) params.set('category', nextCategory);
    else params.delete('category');
    router.push(`?${params.toString()}`);
  }

  return (
    <section
      className={`${styles.exploreBlog} ${isCaughtUp ? styles.caughtUpSection : ''}`}
      aria-labelledby="explore-blog-heading"
    >
      <div className="container-lg">
        <div className={styles.sectionHeading}>
          <h2 id="explore-blog-heading">Explore Our Blogs</h2>
          <div className={styles.filters} role="group" aria-label="Blog categories">
            <button
              type="button"
              aria-label="All Categories"
              aria-pressed={!category}
              onClick={() => navigate(1, '')}
            >
              All
            </button>
            {categories.map(({ id, name, slug }) => (
              <button
                key={id}
                type="button"
                aria-pressed={category === slug}
                onClick={() => navigate(1, slug)}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        {posts.length > 0 ? (
          <div className={styles.grid}>
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`${blogPath}/${encodeURIComponent(post.slug)}`}
                className={styles.items}
                aria-label={post.title}
              >
                <div className={styles.image}>
                  <img src={post.image} alt="" loading="lazy" />
                </div>
                <div className={styles.details}>
                  <span>{formatDate(post.publishedAt)}</span>
                  <h3>{post.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        ) : isCaughtUp ? (
          <p className={styles.caughtUp} role="status">No more articles to show.</p>
        ) : (
          <BlogEmptyState
            title="No articles in this view"
            description="Choose another category or return to the full collection."
            href={blogPath}
            linkLabel="View all guides"
          />
        )}
        <BlogPagination page={page} pageCount={pageCount} onChange={nextPage => navigate(nextPage, category)} />
      </div>
    </section>
  );
}
