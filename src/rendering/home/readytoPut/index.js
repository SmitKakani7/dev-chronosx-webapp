"use client";
import React from 'react';
import CommonCta from '@/components/commonCta';
import { useLanguage } from '@/context/LanguageContext';

export default function ReadytoPut() {
  const { t } = useLanguage();

  return (
    <CommonCta
      badge={t('homeSections.readyToPut.badge', 'INSTANT INSTITUTIONAL ACCESS')}
      title1={t('homeSections.readyToPut.title1', 'Ready to Trade')}
      title2={t('homeSections.readyToPut.title2', 'Smarter with AI?')}
      description={t('homeSections.readyToPut.description', 'Access powerful AI-driven market insights, advanced trading analytics, and intelligent risk management tools to make more informed trading decisions with Lunar Wolf.')}
      primaryBtnText={t('homeSections.readyToPut.primaryBtnText', 'GET STARTED NOW')}
      primaryBtnAction="/dashboard"
    />
  );
}
