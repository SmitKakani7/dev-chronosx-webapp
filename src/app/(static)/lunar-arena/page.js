import Image from 'next/image';
import CommonCta from '@/components/commonCta';
import styles from './lunarArena.module.scss';

export const metadata = {
  title: 'Lunar Arena — Coming Soon | Lunar Wolf',
  description: 'Lunar Arena is coming soon.',
};

export default function LunarArenaPage() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="lunar-arena-title">
        <div className={styles.launchPanel}>
          <div className={styles.content}>
            <p className={styles.status}>Coming Soon</p>
            <h1 id="lunar-arena-title" className={styles.title}>Lunar Arena</h1>
            <p className={styles.description}>
              A new space to compare automated trading strategies and explore verified performance.
            </p>
          </div>

          <div className={styles.artwork} aria-hidden="true">
            <div className={styles.orbits}>
              <div className={styles.moon}>
                <Image
                  src="/assets/images/wolf-moon.webp"
                  alt=""
                  fill
                  loading="eager"
                  sizes="(max-width: 720px) 150px, 240px"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <CommonCta
        title1="Ready to Bring AI to"
        title2="Your Trading Desk?"
        description="Experience institutional-grade AI chart intelligence, pattern detection, and quantitative strategies in just a few minutes."
      />
    </>
  );
}
