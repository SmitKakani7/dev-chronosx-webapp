'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import styles from './blogBanner.module.scss';

const MotionLink = motion.create(Link);
const ease = [0.16, 1, 0.3, 1];

const bannerMotion = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.2, delayChildren: 0.3 } },
};

const textMotion = {
  hidden: { opacity: 0, y: 30 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.9, ease } },
};

const cardMotion = {
  hidden: { opacity: 0, scale: 0.98, y: 40 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { duration: 1, ease, delay: 0.2 } },
};

export default function BlogBanner({ post, blogPath }) {
  const href = `${blogPath}/${encodeURIComponent(post.slug)}`;
  const reduceMotion = useReducedMotion();

  return (
    <div className={styles.blogLayer}>
      <div className="container-lg">
        <motion.div
          className={styles.blogbanner}
          initial={reduceMotion ? false : 'hidden'}
          animate={reduceMotion ? 'visible' : undefined}
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={bannerMotion}
        >
          <div className={styles.textgrid}>
            <div style={{ overflow: 'hidden' }}>
              <motion.h2 variants={textMotion}>
                Lunar Wolf <span>Learning Hub</span>
              </motion.h2>
            </div>
            <div style={{ overflow: 'hidden' }}>
              <motion.p variants={textMotion}>
                Explore practical guides on automated trading, EURUSD, broker execution, risk management, and Lunar Wolf EA usage.
              </motion.p>
            </div>
          </div>

          <motion.div
            className={styles.blogCard}
            variants={cardMotion}
            whileHover={reduceMotion ? undefined : { y: -8, transition: { duration: 0.4, ease: 'easeOut' } }}
          >
            <Link href={href} className={styles.image} aria-label={post.title}>
              <motion.img
                src={post.image}
                alt=""
                whileHover={reduceMotion ? undefined : { scale: 1.08 }}
                transition={{ duration: 0.8, ease }}
              />
            </Link>
            <div className={styles.Content}>
              <div className={styles.topContent}>
                <motion.span variants={textMotion}>Featured Article</motion.span>
                <motion.h2 variants={textMotion}>{post.title}</motion.h2>
                <motion.p variants={textMotion}>{post.description}</motion.p>
                <MotionLink
                  href={href}
                  variants={textMotion}
                  whileHover={reduceMotion ? undefined : { x: 10 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                  style={{ display: 'inline-block', cursor: 'pointer' }}
                >
                  Read More...
                </MotionLink>
              </div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </div>
  );
}
