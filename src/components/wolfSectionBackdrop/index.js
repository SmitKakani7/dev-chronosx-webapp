"use client";
import React from 'react';
import styles from './wolfSectionBackdrop.module.scss';

const MOTIF_CONFIG = {
  'howl-right': {
    src: '/assets/images/wolf-howling.png',
    className: styles.motifHowlRight,
    screenOnlyDark: false,
  },
  'howl-left': {
    src: '/assets/images/wolf-hero-left.png',
    className: styles.motifHowlLeft,
    screenOnlyDark: false,
  },
  'cyber-right': {
    src: '/assets/images/wolf-hero-right.png',
    className: styles.motifCyberRight,
    screenOnlyDark: false,
  },
  'emblem-subtle': {
    src: '/assets/images/wolf-footer-bg.webp',
    className: styles.motifEmblemSubtle,
    screenOnlyDark: false,
  },
  'pack-horizon': {
    src: '/assets/images/wolf-three.webp',
    className: styles.motifPackHorizon,
    screenOnlyDark: true,
  },
  'moon-tr': {
    src: '/assets/images/wolf-moon.webp',
    className: styles.motifMoonTopRight,
    screenOnlyDark: false,
  },
  'moon-tl': {
    src: '/assets/images/wolf-moon.webp',
    className: styles.motifMoonTopLeft,
    screenOnlyDark: false,
  },
};

export default function WolfSectionBackdrop({
  orbPattern = 'diagonal-tr',
  wolfMotif = 'none',
  withSmoke = false,
  className = '',
}) {
  const motif = wolfMotif && wolfMotif !== 'none' ? MOTIF_CONFIG[wolfMotif] : null;

  return (
    <div
      className={`${styles.wolfBackdrop} ${className}`.trim()}
      data-wolf-backdrop="true"
      aria-hidden="true"
    >
      {/* Volumetric Lunar Wolf Radial Orbs */}
      {orbPattern === 'diagonal-tr' && (
        <>
          <div className={`${styles.orb} ${styles.orbTopRight}`} />
          <div className={`${styles.orb} ${styles.orbBottomLeft}`} />
        </>
      )}

      {orbPattern === 'diagonal-tl' && (
        <>
          <div className={`${styles.orb} ${styles.orbTopLeft}`} />
          <div className={`${styles.orb} ${styles.orbBottomRight}`} />
        </>
      )}

      {orbPattern === 'center-halo' && (
        <>
          <div className={`${styles.orb} ${styles.orbCenterHalo}`} />
          <div className={`${styles.orb} ${styles.orbBottomRight}`} />
        </>
      )}

      {/* Atmospheric Dark Smoke Texture (Dark Mode only) */}
      {withSmoke && (
        <img
          src="/assets/images/wolf-smoke.webp"
          alt=""
          className={styles.smokeLayer}
          loading="lazy"
          decoding="async"
        />
      )}

      {/* Optional Wolf / Moon / Emblem Visual Accent */}
      {motif && (
        <img
          src={motif.src}
          alt=""
          className={`${styles.wolfMotifBase} ${motif.className} ${motif.screenOnlyDark ? styles.darkScreenOnly : ''}`}
          loading="lazy"
          decoding="async"
        />
      )}

      {/* Soft Obsidian & Cyan Atmospheric Depth Vignette */}
      <div className={styles.depthVignette} />
    </div>
  );
}
