"use client";
import React, { useState } from 'react';
import Link from 'next/link';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { COURSES_CONTENT } from '../landingData';
import styles from './CoursesSection.module.scss';
import shared from '../shared.module.scss';

export default function CoursesSection() {
  const [activeTrack, setActiveTrack] = useState(0);

  return (
    <section className={`${shared.section} ${styles.coursesSection}`}>
      <WolfSectionBackdrop orbPattern="diagonal-tr" withSmoke />
      <div className="container-xl">
        <div className={styles.curriculumLayout}>
          {/* Left Sticky Editorial Summary */}
          <div className={styles.leftAnchor}>
            <span className={styles.eyebrow}>{COURSES_CONTENT.badge}</span>
            <h2>
              {COURSES_CONTENT.title1}{' '}
              <span>{COURSES_CONTENT.title2}</span>
            </h2>
            <p>{COURSES_CONTENT.description}</p>

            <Link href={COURSES_CONTENT.cta.href} className={shared.primaryBtn}>
              <span>{COURSES_CONTENT.cta.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>

          {/* Right Open Numbered Syllabus Strips (No Boxy Card Grid) */}
          <div className={styles.syllabusList}>
            {COURSES_CONTENT.categories.map((course, idx) => {
              const isActive = idx === activeTrack;
              return (
                <Link
                  key={course.title}
                  href={COURSES_CONTENT.cta.href}
                  onMouseEnter={() => setActiveTrack(idx)}
                  className={`${styles.syllabusRow} ${isActive ? styles.syllabusRowActive : ''}`}
                >
                  <span className={styles.trackIndex}>{String(idx + 1).padStart(2, '0')}</span>

                  <div className={styles.trackContent}>
                    <div className={styles.trackHead}>
                      <h3>{course.title}</h3>
                      <span className={styles.trackTag}>{course.tag}</span>
                    </div>
                    <p>{course.desc}</p>
                    <div className={styles.topicsInline}>
                      {course.topics.map((topic) => (
                        <span key={topic}>{topic}</span>
                      ))}
                    </div>
                  </div>

                  <span className={styles.rowArrow} aria-hidden="true">→</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
