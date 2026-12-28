"use client";
import React, { useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import classNames from 'classnames';
import CountUp from '@/components/countUp';
import EduIcon from '../../components/EduIcon';
import LiquidGlass from '../../components/LiquidGlass';
import useScrollTimeline from '../../useScrollTimeline';
import HeroStreaks from './HeroStreaks';
import ui from '../../styles/ui.module.scss';
import styles from './hero.module.scss';

const PORTRAIT = '/assets/images/education/hero/student-lunar-wolf-hoodie-blond-v3-4k.webp';

const HIGHLIGHTS = [
  { icon: 'candles', text: 'Read market structure and price action with confidence' },
  { icon: 'target', text: 'Check what you know with timed practice tests' },
  { icon: 'nodes', text: 'Build and backtest strategies without overfitting' },
  { icon: 'level', text: 'Track your progress and pick up where you left off' },
];

export default function Hero({ facts, isLoading, startHref }) {
  const root = useRef(null);

  // Scrolling lifts the words away. The portrait stays put so none of it slides out of view.
  useScrollTimeline(root, ({ gsap, pinned }) => {
    const timeline = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 },
    });
    if (pinned) {
      timeline.to('[data-hero="copy"]', { yPercent: -18, autoAlpha: 0 }, 0);
    }
  });

  return (
    <section ref={root} className={styles.hero} aria-labelledby="edu-hero">
      <div className={styles.backdrop} aria-hidden="true">
        <div className={styles.photo}>
          <div className={styles.media}>
            <Image src={PORTRAIT} alt="" width={3840} height={2163} quality={90} priority sizes="100vw" />
          </div>
        </div>
        <HeroStreaks />
      </div>

      <div className={classNames('container', styles.inner)}>
        <div className={styles.copy} data-hero="copy">
          <h1 id="edu-hero" className={styles.headline}>
            <strong>Learn smarter.</strong>{' '}
            <span>Achieve more.</span>
          </h1>
          <p className={styles.lead}>
            Discover expert-led courses, which build the skills that shape your future.
          </p>
          <div className={ui.actions}>
            <Link href="/education/courses" className={ui.btnPrimary}>
              Explore Courses
              <EduIcon name="arrow" className={ui.arrow} />
            </Link>
            <Link href={startHref} className={ui.btnGlass}>Start Learning</Link>
          </div>
        </div>

        <div className={styles.cards}>
          <LiquidGlass as="dl" className={classNames(styles.card, styles.facts)} aria-busy={isLoading}>
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>
                  {isLoading && !fact.isStatic
                    ? <span className={styles.factSkeleton} aria-hidden="true">0</span>
                    : <CountUp to={fact.value ?? 0} suffix={fact.suffix} format={fact.format} duration={1.8} />}
                </dd>
              </div>
            ))}
          </LiquidGlass>
          <LiquidGlass as="ul" className={classNames(styles.card, styles.highlights)}>
            {HIGHLIGHTS.map(({ icon, text }) => (
              <li key={icon}>
                <span className={styles.icon}><EduIcon name={icon} size={20} /></span>
                {text}
              </li>
            ))}
          </LiquidGlass>
        </div>
      </div>
    </section>
  );
}
