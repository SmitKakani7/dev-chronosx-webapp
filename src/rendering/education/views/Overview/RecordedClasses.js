import React from 'react';
import Link from 'next/link';
import EduIcon from '../../components/EduIcon';
import { CLASSES_PATH, MY_CLASSES_PATH } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';

/** The way in to the recorded video classes. */
export default function RecordedClasses() {
  return (
    <section className={ui.section} aria-labelledby="recorded-classes">
      <div className={ui.empty}>
        <h2 id="recorded-classes" className={ui.display}>Recorded <strong>classes</strong></h2>
        <p>Watch full video classes at your own pace, and continue where you stopped on any device.</p>
        <div className={ui.actions}>
          <Link href={CLASSES_PATH} className={ui.btnPrimary}>
            Browse classes
            <EduIcon name="arrow" className={ui.arrow} />
          </Link>
          <Link href={MY_CLASSES_PATH} className={ui.btnGlass}>My classes</Link>
        </div>
      </div>
    </section>
  );
}
