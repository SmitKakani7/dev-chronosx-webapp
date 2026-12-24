import styles from '@/rendering/blog/blog.module.scss';

export default function LearningHubLayout({ children }) {
  return <div className={styles.learningHub}>{children}</div>;
}
