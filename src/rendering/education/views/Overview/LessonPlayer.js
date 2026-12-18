"use client";
import React, { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import LessonChart from './LessonChart';
import styles from './lessonPlayer.module.scss';

const DURATION = 14;
// How long the finished chart stays up before the walkthrough starts over.
const LOOP_PAUSE_MS = 1500;
// Share of the player on screen before it starts by itself.
const START_RATIO = 0.55;

/** A short walkthrough drawn live. Starts by itself when first seen, then loops. */
export default function LessonPlayer({ course, lesson }) {
  const root = useRef(null);
  const reduced = useReducedMotion();
  const [time, setTime] = useState(DURATION);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isInView, setIsInView] = useState(false);

  useEffect(() => {
    if (reduced) {
      setIsPlaying(false);
      setTime(DURATION);
      return undefined;
    }
    let hasStarted = false;
    const observer = new IntersectionObserver(([entry]) => {
      setIsInView(entry.isIntersecting);
      if (hasStarted || entry.intersectionRatio < START_RATIO) return;
      hasStarted = true;
      setTime(0);
      setIsPlaying(true);
    }, { threshold: [0, START_RATIO] });
    observer.observe(root.current);
    return () => observer.disconnect();
  }, [reduced]);

  const hasEnded = time >= DURATION;
  const isRunning = isPlaying && isInView;

  useEffect(() => {
    if (!isRunning || hasEnded) return undefined;
    let frame;
    let last = performance.now();
    const tick = (now) => {
      const delta = Math.min(0.1, (now - last) / 1000);
      last = now;
      setTime((current) => Math.min(DURATION, current + delta));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isRunning, hasEnded]);

  useEffect(() => {
    if (!isRunning || !hasEnded) return undefined;
    const timer = setTimeout(() => setTime(0), LOOP_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [isRunning, hasEnded]);

  return (
    <div ref={root} className={styles.player}>
      <div className={styles.bar}>
        <span>{course.title}</span>
        <span>Lesson 1 of {course.lessonSlugs.length}</span>
      </div>
      <div className={styles.screen}>
        <h3>{lesson.title}</h3>
        <LessonChart progress={time / DURATION} />
      </div>
    </div>
  );
}
