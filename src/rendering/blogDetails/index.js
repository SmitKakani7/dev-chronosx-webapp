import BlogInformation from './blogInformation';
import styles from './blogDetails.module.scss';

export default function BlogDetails({ post, related, blogPath }) {
  return (
    <>
      <div className={styles.detailsLayer}>
        <div className="container-lg">
          <div className={styles.blogDetails}>
            <div className={styles.textgrid}>
              <h2>{post.title}</h2>
              <p>{post.description}</p>
            </div>
          </div>
          <div className={styles.banner}>
            <img src={post.image} alt="" />
          </div>
        </div>
      </div>
      <BlogInformation post={post} related={related} blogPath={blogPath} />
    </>
  );
}
