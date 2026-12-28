"use client";
import React, { useRef } from 'react';
import Image from 'next/image';
import EduIcon from '../../components/EduIcon';
import ui from '../../styles/ui.module.scss';
import styles from './certificateSection.module.scss';

const SAMPLE_SRC = '/assets/images/education/certificate-sample.jpg';

const STEPS = [
  { icon: 'lessons', title: 'Complete every lesson', text: 'Your progress is saved as you watch, so finish at your own pace.' },
  { icon: 'trophy', title: 'Get your certificate', text: 'Issued in your name as soon as the last lesson is done.' },
  { icon: 'scan', title: 'Share and verify', text: 'Each certificate has its own ID and a public link anyone can check.' },
];

/** Shows learners the certificate they earn by finishing the course. */
export default function CertificateSection({ courseTitle, isOpen = false, headingId = 'certificate' }) {
  const frameRef = useRef(null);

  // Tilt the certificate towards the pointer. CSS turns this off for reduced motion.
  const handleMove = (event) => {
    const frame = frameRef.current;
    if (!frame) return;
    const rect = frame.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    frame.style.setProperty('--tilt-x', `${(-y * 8).toFixed(2)}deg`);
    frame.style.setProperty('--tilt-y', `${(x * 10).toFixed(2)}deg`);
    frame.style.setProperty('--glare-x', `${((x + 0.5) * 100).toFixed(1)}%`);
    frame.style.setProperty('--glare-y', `${((y + 0.5) * 100).toFixed(1)}%`);
  };

  const handleLeave = () => {
    const frame = frameRef.current;
    if (!frame) return;
    ['--tilt-x', '--tilt-y', '--glare-x', '--glare-y'].forEach((name) => frame.style.removeProperty(name));
  };

  return (
    <section className={`${styles.section} ${isOpen ? styles.open : ''}`} aria-labelledby={headingId}>
      <div className={styles.layout}>
        <div className={styles.copy}>
          <span className={styles.badge}>
            <EduIcon name="star" size={14} />
            Certificate included
          </span>
          <h2 id={headingId} className={isOpen ? ui.display : ui.h2}>Earn your <strong>certificate</strong></h2>
          <p className={styles.text}>
            Finish every lesson{courseTitle ? <> of <b>{courseTitle}</b></> : ' of any course'} and you will receive a certificate
            of completion with your name on it.
          </p>
        </div>

        <ol className={styles.steps}>
          {STEPS.map((step, index) => (
            <li key={step.title} className={styles.step}>
              <span className={styles.stepIcon}>
                <EduIcon name={step.icon} size={18} />
                <span className={styles.stepNumber}>{index + 1}</span>
              </span>
              <span>
                <strong>{step.title}</strong>
                <small>{step.text}</small>
              </span>
            </li>
          ))}
        </ol>

        <div className={styles.stage} onPointerMove={handleMove} onPointerLeave={handleLeave}>
          <div ref={frameRef} className={styles.frame}>
            <Image
              src={SAMPLE_SRC}
              alt="Sample Lunar Wolf certificate of completion, issued to John Doe"
              width={1200}
              height={794}
              sizes="(max-width: 1024px) 100vw, 760px"
              className={styles.image}
            />
            <span className={styles.glare} aria-hidden="true" />
            <span className={styles.shine} aria-hidden="true" />
            <span className={styles.sample}>Sample</span>
          </div>
        </div>
      </div>
    </section>
  );
}
