import BlogBanner from './blogBanner';
import ExploreBlog from './exploreBlog';
import styles from './blog.module.scss';

export default function Blog({
  posts = [],
  pageCount = 0,
  categories = [],
  category,
  page,
  blogPath,
  unavailable = false,
}) {
  const [featured, ...otherPosts] = posts;

  return (
    <>
      {featured ? (
        <BlogBanner post={featured} blogPath={blogPath} />
      ) : (
        <div className={styles.noBlogsWrapper}>
          <div className="container-lg">
            <div className={styles.iconBox} aria-hidden="true">
              <svg width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
            </div>
            <h2>{unavailable ? 'Articles Are Temporarily Unavailable' : 'No Articles Found'}</h2>
            <p>
              {unavailable
                ? 'Please check back later.'
                : 'Check back for new articles or explore another category.'}
            </p>
          </div>
        </div>
      )}
      {!unavailable && (featured || categories.length > 0) && (
        <ExploreBlog
          posts={otherPosts}
          categories={categories}
          category={category}
          page={page}
          pageCount={pageCount}
          blogPath={blogPath}
          hasFeatured={Boolean(featured)}
        />
      )}
    </>
  );
}
