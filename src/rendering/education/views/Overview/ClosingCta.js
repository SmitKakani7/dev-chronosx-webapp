"use client";
import React from 'react';
import { useRouter } from 'next/navigation';
import CommonCta from '@/components/commonCta';
import styles from './closingCta.module.scss';

/** The shared call to action that closes the page. */
export default function ClosingCta({ startHref }) {
  const router = useRouter();

  // Courses are public: a string action would send signed-out visitors to login.
  return (
    <CommonCta
      className={styles.cta}
      badge="TRADING ACADEMY"
      title1="Turn Your Learning Goals"
      title2="Into Achievements"
      description="Build new skills, prepare with confidence and turn your learning goals into achievements."
      primaryBtnText="Start Your Learning Journey"
      primaryBtnAction={() => router.push(startHref)}
    />
  );
}
