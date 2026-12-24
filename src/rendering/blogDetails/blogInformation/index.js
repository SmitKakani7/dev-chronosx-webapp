import Link from 'next/link';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import BlogEmptyState from '@/rendering/blog/blogEmptyState';
import styles from './blogInformation.module.scss';

const markdownPlugins = [remarkGfm];

export default function BlogInformation({ post, related, blogPath }) {
  return (
    <div className={styles.blogInformation}>
      <div className="container-lg">
        <div className={styles.grid}>
          <div className={styles.items}>
            <aside className={styles.stickySection} aria-labelledby="related-blog-heading">
              {related.length > 0 ? (
                <>
                  <h2 id="related-blog-heading">Explore Our Blogs</h2>
                  <div className={styles.allCardAlignment}>
                    {related.map(article => (
                      <Link
                        key={article.id}
                        href={`${blogPath}/${encodeURIComponent(article.slug)}`}
                        className={styles.card}
                      >
                        <img src={article.image} alt="" loading="lazy" />
                        <h3>{article.title}</h3>
                      </Link>
                    ))}
                  </div>
                </>
              ) : (
                <div className={styles.allCardAlignment}>
                  <BlogEmptyState
                    title="Explore the Learning Hub"
                    description="There are no related articles for this guide yet."
                    href={blogPath}
                    linkLabel="View all guides"
                    titleId="related-blog-heading"
                  />
                </div>
              )}
            </aside>
          </div>
          <div className={styles.items}>
            <article className={styles.informationAlignment}>
              <Markdown remarkPlugins={markdownPlugins} skipHtml>{post.markdown || ''}</Markdown>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
}
