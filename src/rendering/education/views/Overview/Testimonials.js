"use client";
import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import classNames from 'classnames';
import { TESTIMONIALS } from '../../data/testimonials';
import SceneSlot from '../../three/SceneSlot';
import useScrollTimeline from '../../useScrollTimeline';
import ui from '../../styles/ui.module.scss';
import styles from './testimonials.module.scss';

const COUNT = TESTIMONIALS.length;
// Places either side of the centre portrait. The outermost pair is invisible, so portraits
// join and leave the row unseen.
const OFFSETS = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
const REACHABLE = 2;
const WORD_SECONDS = 0.2;
const HOLD_SECONDS = 3;

const personAt = (position) => TESTIMONIALS[((position % COUNT) + COUNT) % COUNT];

/** Splits a quote into words, marking the ones inside the highlighted phrase. */
function getWords(quote, highlight) {
  const start = highlight ? quote.indexOf(highlight) : -1;
  let at = 0;
  return quote.split(' ').map((text) => {
    const isMarked = start >= 0 && at >= start && at < start + highlight.length;
    at += text.length + 1;
    return { text, isMarked };
  });
}

/** One review at a time: the quote lights up word by word, then the portraits slide on. */
export default function Testimonials() {
  const root = useRef(null);
  const stage = useRef(null);
  // Counts past the end of the list, so the row always slides the way you asked.
  const [position, setPosition] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const { name, role, quote, highlight } = personAt(position);
  const words = getWords(quote, highlight);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting), { threshold: 0.35 });
    observer.observe(stage.current);
    return () => observer.disconnect();
  }, []);

  useScrollTimeline(root, ({ gsap }) => {
    const scrub = (trigger, end) => ({ trigger, start: 'top 95%', end, scrub: 0.6 });
    gsap.from('[data-voices="head"] > *', { y: 50, autoAlpha: 0, stagger: 0.12, ease: 'power2.out', scrollTrigger: scrub('[data-voices="head"]', 'top 55%') });
    gsap.from('[data-voices="stage"]', { y: 80, autoAlpha: 0, ease: 'power2.out', scrollTrigger: scrub('[data-voices="stage"]', 'top 55%') });
  });

  return (
    <section ref={root} className={styles.section} aria-labelledby="edu-voices">
      <SceneSlot name="cubes" className={styles.scene} turn={position} />

      <div className={ui.head} data-voices="head">
        <span className={styles.badge}>Testimonials</span>
        <h2 id="edu-voices" className={ui.display}>Trusted by traders <strong>building their edge</strong></h2>
        <p className={ui.displayLead}>See how traders use Lunar Wolf to plan, test and manage their trades.</p>
      </div>

      <div
        ref={stage}
        className={classNames(styles.stage, { [styles.waiting]: !isInView })}
        data-voices="stage"
      >
        <blockquote className={styles.quote}>
          <p key={position}>
            {words.map(({ text, isMarked }, i) => (
              <React.Fragment key={i}>
                <span className={classNames(styles.word, { [styles.marked]: isMarked })} style={{ animationDelay: `${i * WORD_SECONDS}s` }}>{text}</span>
                {' '}
              </React.Fragment>
            ))}
          </p>
        </blockquote>

        {/* Runs for as long as the review should stay, so pausing it pauses the row. */}
        <i
          key={`timer-${position}`}
          className={styles.timer}
          style={{ animationDuration: `${words.length * WORD_SECONDS + HOLD_SECONDS}s` }}
          onAnimationEnd={() => setPosition(position + 1)}
          aria-hidden="true"
        />

        <div className={styles.row} role="group" aria-label="Choose a review">
          {OFFSETS.map((offset) => {
            const person = personAt(position + offset);
            const isReachable = Math.abs(offset) <= REACHABLE;
            return (
              <button
                key={position + offset}
                type="button"
                className={classNames(styles.person, { [styles.current]: offset === 0 })}
                style={{ '--offset': offset, '--side-shift': Math.sign(offset) }}
                data-distance={Math.abs(offset)}
                aria-label={`Review from ${person.name}`}
                aria-current={offset === 0 || undefined}
                aria-hidden={!isReachable || undefined}
                tabIndex={isReachable ? undefined : -1}
                onClick={() => setPosition(position + offset)}
              >
                {person.photo
                  ? <Image src={person.photo} alt="" fill sizes="200px" quality={90} />
                  : <span className={styles.initials}>{person.initials}</span>}
              </button>
            );
          })}
        </div>

        <p key={name} className={styles.name}>
          <strong>{name}</strong>
          <span>{role}</span>
        </p>
      </div>
    </section>
  );
}
