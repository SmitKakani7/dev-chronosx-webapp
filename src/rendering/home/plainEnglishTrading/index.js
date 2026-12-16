"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import styles from './plainEnglishTrading.module.scss';
import { authNavigate } from '@/lib/authRedirect';
import { useLanguage } from '@/context/LanguageContext';
import SectionHeader from '@/components/sectionHeader';

const FEATURE_ICONS = [
  // 01 AI Strategy Creation (</>)
  (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
      <line x1="14" y1="4" x2="10" y2="20" />
    </svg>
  ),
  // 02 Visual Bot Customization (Sliders)
  (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="7" x2="20" y2="7" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="17" x2="20" y2="17" />
      <circle cx="9" cy="7" r="2.2" fill="currentColor" />
      <circle cx="15" cy="12" r="2.2" fill="currentColor" />
      <circle cx="10" cy="17" r="2.2" fill="currentColor" />
    </svg>
  ),
  // 03 Historical Backtesting (Rising Trend Chart)
  (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 5-5" />
      <path d="M16 8h3v3" />
    </svg>
  ),
  // 04 Smart Risk Validation (Shield Check)
  (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  ),
];

const CANDLESTICK_BARS = [
  { x: 24, y: 268, h: 36, w: 7 },
  { x: 52, y: 248, h: 48, w: 7 },
  { x: 80, y: 256, h: 32, w: 7 },
  { x: 108, y: 232, h: 52, w: 7 },
  { x: 136, y: 242, h: 34, w: 7 },
  { x: 164, y: 214, h: 46, w: 7 },
  { x: 192, y: 224, h: 30, w: 7 },
  { x: 968, y: 174, h: 44, w: 7 },
  { x: 996, y: 148, h: 54, w: 7 },
  { x: 1024, y: 156, h: 36, w: 7 },
  { x: 1052, y: 122, h: 58, w: 7 },
  { x: 1080, y: 130, h: 40, w: 7 },
  { x: 1108, y: 94, h: 62, w: 7 },
  { x: 1136, y: 74, h: 50, w: 7 },
  { x: 1164, y: 46, h: 64, w: 7 },
];

const SPARKLES = [
  { left: '22%', top: '30%', delay: '0s' },
  { left: '76%', top: '26%', delay: '0.7s' },
  { left: '28%', top: '66%', delay: '1.4s' },
  { left: '72%', top: '62%', delay: '2.1s' },
  { left: '48%', top: '16%', delay: '1.1s' },
];

function CenterChessStage() {
  return (
    <div className={styles.centerStage} aria-hidden="true">
      <div className={styles.centerAura} />
      <div className={styles.holoVerticalRays} />

      {SPARKLES.map((s, i) => (
        <span
          key={i}
          className={styles.sparkleDot}
          style={{ left: s.left, top: s.top, animationDelay: s.delay }}
        />
      ))}

      <svg className={styles.chessHeroSvg} viewBox="0 0 360 360" fill="none">
        <defs>
          <radialGradient id="pedestalGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.52" />
            <stop offset="60%" stopColor="#0ea5e9" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="holoKingGrad" x1="180" y1="54" x2="180" y2="262" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ecfeff" stopOpacity="0.95" />
            <stop offset="32%" stopColor="#38bdf8" stopOpacity="0.72" />
            <stop offset="72%" stopColor="#0284c7" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="0.85" />
          </linearGradient>
          <linearGradient id="holoPawnGrad" x1="0" y1="155" x2="0" y2="245" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#0c4a6e" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="orbitStrokeA" x1="60" y1="130" x2="300" y2="190" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#e0f2fe" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.15" />
          </linearGradient>
        </defs>

        {/* Subtle Isometric Perspective Floor Grid */}
        <g opacity="0.22" stroke="#38bdf8" strokeWidth="0.8">
          <line x1="40" y1="276" x2="180" y2="206" />
          <line x1="70" y1="292" x2="210" y2="222" />
          <line x1="100" y1="308" x2="240" y2="238" />
          <line x1="130" y1="324" x2="270" y2="254" />
          <line x1="320" y1="276" x2="180" y2="206" />
          <line x1="290" y1="292" x2="150" y2="222" />
          <line x1="260" y1="308" x2="120" y2="238" />
          <line x1="230" y1="324" x2="90" y2="254" />
        </g>

        {/* Beveled Isometric Chessboard Pedestal */}
        <polygon
          points="180,214 318,266 180,318 42,266"
          fill="rgba(7, 26, 46, 0.85)"
          stroke="rgba(103, 232, 249, 0.65)"
          strokeWidth="1.6"
        />
        <polygon
          points="180,225 292,266 180,307 68,266"
          fill="url(#pedestalGlow)"
          stroke="rgba(125, 211, 252, 0.4)"
          strokeWidth="1"
        />
        {/* Board Corner Nodes */}
        {[
          [180, 214],
          [318, 266],
          [180, 318],
          [42, 266],
        ].map(([cx, cy], idx) => (
          <circle key={idx} cx={cx} cy={cy} r="3.2" fill="#a5f3fc" className={styles.nodePulse} />
        ))}

        <ellipse cx="180" cy="264" rx="86" ry="26" stroke="#22d3ee" strokeOpacity="0.55" strokeWidth="1.4" className={styles.baseRingPulse} />
        <ellipse cx="180" cy="264" rx="56" ry="17" stroke="#bae6fd" strokeOpacity="0.92" strokeWidth="1.6" />

        {/* Flanking Holographic Pawns */}
        {[
          { x: 102, y: 248, s: 0.86 },
          { x: 132, y: 232, s: 0.72 },
          { x: 228, y: 232, s: 0.72 },
          { x: 258, y: 248, s: 0.86 },
        ].map((p, i) => (
          <g key={i} transform={`translate(${p.x}, ${p.y}) scale(${p.s})`} opacity={p.s > 0.8 ? 0.9 : 0.6}>
            <ellipse cx="0" cy="0" rx="18" ry="6" fill="rgba(8,47,73,0.75)" stroke="#67e8f9" strokeOpacity="0.55" />
            <path d="M-13 -2 C-11 -18, -6 -32, -5 -44 L5 -44 C6 -32, 11 -18, 13 -2 Z" fill="url(#holoPawnGrad)" stroke="#a5f3fc" strokeOpacity="0.55" />
            <circle cx="0" cy="-53" r="10" fill="url(#holoPawnGrad)" stroke="#cffafe" strokeOpacity="0.7" />
          </g>
        ))}

        {/* Levitating Holographic King Piece */}
        <g className={styles.kingFloatGroup}>
          <path d="M180 46 V68 M171 55 H189" stroke="#ecfeff" strokeWidth="3.5" strokeLinecap="round" />
          <path
            d="M160 74 L180 66 L200 74 L194 96 H166 Z"
            fill="url(#holoKingGrad)"
            stroke="#cffafe"
            strokeWidth="1.5"
          />
          <ellipse cx="180" cy="99" rx="19" ry="5" fill="rgba(14,116,144,0.7)" stroke="#a5f3fc" strokeWidth="1.3" />
          <path
            d="M163 103 C166 142, 156 196, 146 238 H214 C204 196, 194 142, 197 103 Z"
            fill="url(#holoKingGrad)"
            stroke="#bae6fd"
            strokeWidth="1.6"
          />
          {/* Inner Holo Spine Highlight */}
          <line x1="180" y1="106" x2="180" y2="234" stroke="rgba(236, 254, 255, 0.36)" strokeWidth="1.2" strokeDasharray="3 4" />
          <ellipse cx="180" cy="241" rx="38" ry="10" fill="rgba(12,74,110,0.8)" stroke="#a5f3fc" strokeWidth="1.5" />
          <ellipse cx="180" cy="252" rx="44" ry="12" fill="rgba(8,47,73,0.9)" stroke="#38bdf8" strokeWidth="1.8" />
        </g>

        {/* Dual Crossing 3D Orbital Rings + Traveling Comets */}
        <g transform="rotate(-16 180 152)">
          <ellipse cx="180" cy="152" rx="92" ry="23" stroke="url(#orbitStrokeA)" strokeWidth="2.1" className={styles.kingOrbitRing} />
          <ellipse cx="180" cy="152" rx="92" ry="23" stroke="#ecfeff" strokeWidth="2.6" strokeDasharray="24 340" strokeLinecap="round" className={styles.orbitComet} />
        </g>
        <g transform="rotate(16 180 158)">
          <ellipse cx="180" cy="158" rx="88" ry="21" stroke="rgba(56, 189, 248, 0.45)" strokeWidth="1.6" />
          <ellipse cx="180" cy="158" rx="88" ry="21" stroke="#67e8f9" strokeWidth="2.4" strokeDasharray="20 330" strokeLinecap="round" className={styles.orbitCometReverse} />
        </g>

        {/* Floating Micro-Telemetry Widgets around Pedestal */}
        {/* Bottom-left Mini Equity Curve */}
        <g transform="translate(54, 294)" opacity="0.85">
          <rect x="0" y="0" width="52" height="32" rx="6" fill="rgba(7, 26, 46, 0.85)" stroke="rgba(56, 189, 248, 0.45)" />
          <path d="M6 24 L16 18 L25 20 L35 11 L46 8" stroke="#34d399" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* Bottom-right Mini Radar Gauge */}
        <g transform="translate(278, 304)" opacity="0.85">
          <circle cx="0" cy="0" r="16" fill="rgba(7, 26, 46, 0.85)" stroke="rgba(56, 189, 248, 0.45)" />
          <path d="M0 0 L0 -12 A12 12 0 0 1 11 4 Z" fill="rgba(56, 189, 248, 0.55)" />
        </g>

        {/* Top-right Neural Constellation */}
        <g transform="translate(274, 96)" opacity="0.78">
          <line x1="0" y1="12" x2="18" y2="0" stroke="rgba(125, 211, 252, 0.5)" />
          <line x1="18" y1="0" x2="28" y2="18" stroke="rgba(125, 211, 252, 0.5)" />
          <line x1="0" y1="12" x2="28" y2="18" stroke="rgba(125, 211, 252, 0.5)" />
          <circle cx="0" cy="12" r="2.6" fill="#67e8f9" />
          <circle cx="18" cy="0" r="2.6" fill="#34d399" />
          <circle cx="28" cy="18" r="2.6" fill="#67e8f9" />
        </g>
      </svg>
    </div>
  );
}

const cardContainerVariants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

const cardItemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function PlainEnglishTrading() {
  const router = useRouter();
  const { t } = useLanguage();

  const leftCards = [
    {
      id: 'ai-strategy-creation',
      icon: FEATURE_ICONS[0],
      showLangChips: true,
      title: t('homeSections.plainEnglishTrading.feature1Title', 'AI Strategy Creation'),
      desc: t(
        'homeSections.plainEnglishTrading.feature1Desc',
        'Describe your trading idea in natural language and let AI convert it into structured trading rules.'
      ),
    },
    {
      id: 'historical-backtesting',
      icon: FEATURE_ICONS[2],
      title: t('homeSections.plainEnglishTrading.feature3Title', 'Historical Backtesting'),
      desc: t(
        'homeSections.plainEnglishTrading.feature3Desc',
        'Test your trading bots across historical FX pairs, Gold and multiple timeframes.'
      ),
    },
  ];

  const rightCards = [
    {
      id: 'visual-bot-customization',
      icon: FEATURE_ICONS[1],
      title: t('homeSections.plainEnglishTrading.feature2Title', 'Visual Bot Customization'),
      desc: t(
        'homeSections.plainEnglishTrading.feature2Desc',
        'Customize indicators, entry conditions, stop-loss, take-profit and execution rules without coding.'
      ),
    },
    {
      id: 'smart-risk-validation',
      icon: FEATURE_ICONS[3],
      title: t('homeSections.plainEnglishTrading.feature4Title', 'Smart Risk Validation'),
      desc: t(
        'homeSections.plainEnglishTrading.feature4Desc',
        'Validate lot sizes, position limits, indicator ranges and risk parameters before every run.'
      ),
    },
  ];



  const renderCard = (card) => (
    <motion.button
      key={card.id}
      type="button"
      variants={cardItemVariants}
     
      className={styles.featureCard}
    >
      <span className={styles.cardShimmer} aria-hidden="true" />
      <div className={styles.iconColumn}>
        <span className={styles.iconGlyph}>{card.icon}</span>
      </div>
      <div className={styles.cardBody}>
        <h3>{card.title}</h3>
        <p>{card.desc}</p>
      </div>
      <span className={styles.arrowOrbit} aria-hidden="true">
        <span className={styles.arrowRing} />
        <span className={styles.arrowGlyph}>→</span>
      </span>
    </motion.button>
  );

  return (
    <section className={styles.section} aria-labelledby="plain-english-heading">
      {/* Diagonal Volumetric Light Beam */}
      <div className={styles.diagonalBeam} aria-hidden="true" />

      {/* Background Candlesticks + Animated Flowing Trend Waves */}
      <svg className={styles.candlestickBg} viewBox="0 0 1200 340" fill="none" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="bgWaveGrad" x1="0" y1="0" x2="1200" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.15" />
            <stop offset="35%" stopColor="#67e8f9" stopOpacity="0.75" />
            <stop offset="70%" stopColor="#38bdf8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.85" />
          </linearGradient>
        </defs>
        {CANDLESTICK_BARS.map((bar, idx) => (
          <g key={idx} className={styles.candleBar} style={{ animationDelay: `${(idx % 6) * 0.45}s` }}>
            <line x1={bar.x + bar.w / 2} y1={bar.y - 16} x2={bar.x + bar.w / 2} y2={bar.y + bar.h + 16} stroke="rgba(56, 189, 248, 0.28)" strokeWidth="1.4" />
            <rect x={bar.x} y={bar.y} width={bar.w} height={bar.h} rx="2" fill="rgba(56, 189, 248, 0.25)" />
          </g>
        ))}
        {/* Flowing glowing wave lines */}
        <path
          d="M0 286 C85 240, 150 318, 250 264 C350 210, 420 295, 540 278"
          stroke="url(#bgWaveGrad)"
          strokeWidth="1.8"
          pathLength="100"
          className={styles.waveFlow}
        />
        <path
          d="M840 250 C925 220, 995 168, 1075 130 C1125 106, 1165 78, 1200 54"
          stroke="url(#bgWaveGrad)"
          strokeWidth="1.8"
          pathLength="100"
          className={styles.waveFlow}
        />
      </svg>

      <div className={styles.ambientGlow} aria-hidden="true" />

      <div className={styles.container}>
        <div className={styles.headerWrap}>
          <SectionHeader
            badge={t('homeSections.plainEnglishTrading.badge', 'INTELLIGENT AI TRADING BOT BUILDER')}
            title1={t('homeSections.plainEnglishTrading.title1', 'Build Smarter Bots.')}
            title2={t('homeSections.plainEnglishTrading.title2', 'Trade Your Strategy.')}
            description={t(
              'homeSections.plainEnglishTrading.description',
              'Turn your trading ideas into automated strategies without writing a single line of code. Describe your strategy in your preferred language, customize trading rules visually, and validate bot performance with historical backtesting before deployment.'
            )}
          />
          <div className={styles.titleEnergyAura} aria-hidden="true" />
        </div>

        {/* 3-Column Showcase: 2 Left Cards | Center Holographic Chess King | 2 Right Cards */}
        <motion.div
          className={styles.showcaseGrid}
          variants={cardContainerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
        >
          <div className={styles.cardCol}>{leftCards.map(renderCard)}</div>
          <motion.div variants={cardItemVariants}>
            <CenterChessStage />
          </motion.div>
          <div className={styles.cardCol}>{rightCards.map(renderCard)}</div>
        </motion.div>

        {/* Bottom Centered Pill CTA Bar with Sweeping Energy Wave */}
        <motion.div
          className={styles.bottomCtaBar}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className={styles.ctaWaveLine} aria-hidden="true" />

          <div className={styles.ctaBarLeft}>
            <span className={styles.trophyBox} aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M4 22h16" />
                <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
                <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            </span>
            <div className={styles.ctaBarCopy}>
              <strong>{t('homeSections.plainEnglishTrading.title1', 'Build Smarter Bots.')}</strong>
              <span>{t('homeSections.plainEnglishTrading.title2', 'Trade Your Strategy.')}</span>
            </div>
          </div>

          <button type="button" className={styles.ctaPillBtn}>
            <span>{t('homeSections.plainEnglishTrading.ctaLabel', 'Explore AI Bot Builder')}</span>
            <span className={styles.ctaArrow} aria-hidden="true">→</span>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
