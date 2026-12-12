"use client";
import React from 'react';
import CommonCta from '@/components/commonCta';
import { FINAL_CTA_CONTENT } from '../landingData';
import styles from './FinalCtaSection.module.scss';

export default function FinalCtaSection() {
  return (
    <div className={styles.finalCtaWrap}>
      <CommonCta
        badge={FINAL_CTA_CONTENT.badge}
        title1={FINAL_CTA_CONTENT.title1}
        title2={FINAL_CTA_CONTENT.title2}
        description={FINAL_CTA_CONTENT.description}
        primaryBtnText={FINAL_CTA_CONTENT.primaryBtnText}
        primaryBtnAction={FINAL_CTA_CONTENT.primaryBtnAction}
      />
    </div>
  );
}
