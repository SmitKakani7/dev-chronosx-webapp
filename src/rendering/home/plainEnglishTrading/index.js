'use client'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { authNavigate } from '@/lib/authRedirect'
import SectionHeader from '@/components/sectionHeader'
import { useLanguage } from '@/context/LanguageContext'
import styles from './plainEnglishTrading.module.scss'

const getFeatureCards = (t) => [
  {
    id: 'chat',
    colStart: 1,
    rowStart: 1,
    text: t('homeSections.plainEnglishTrading.card_chat', 'Chat naturally in English, Hindi, Gujarati, Arabic, Spanish, and more — AI turns your idea into structured rules.'),
  },
  {
    id: 'agents',
    colStart: 9,
    rowStart: 1,
    text: t('homeSections.plainEnglishTrading.card_agents', 'Backtest across major FX pairs and Gold on multiple timeframes, then export ready-to-run trading bots.'),
  },
  {
    id: 'copy',
    colStart: 4,
    rowStart: 3,
    text: t('homeSections.plainEnglishTrading.card_copy', 'Start in chat or clone verified bot templates and predefined strategies, customize any indicator rule, and save to your library.'),
  },
  {
    id: 'auditor',
    colStart: 8,
    rowStart: 4,
    text: t('homeSections.plainEnglishTrading.card_auditor', 'Built-in validation checks pair limits, lot sizes, indicator ranges, TP/SL safeguards, and slippage before every run.'),
  },
]

// 10x5 board = 50 cells. Indices with subtle tile gradient and/or static chess piece silhouettes.
const TILE_CELLS = new Set([2, 4, 6, 17, 19, 20, 21, 25, 28, 32, 35, 44, 48, 49])

const STATIC_PIECES = {
  2: 'bishop',
  6: 'queen',
  19: 'knight',
  21: 'rook',
  25: 'pawn',
  28: 'queen',
  44: 'king',
  49: 'knight',
}

// Smoothly gliding pieces moving one by one with authentic chess moves (Queen straight/diag, Knight 2.5 L-shape, Bishop diagonal)
const PIECE_PATHS = [
  // Queen: straight & diagonal across empty open squares
  [
    { left: '65%', top: '50%' },
    { left: '75%', top: '30%' },
    { left: '75%', top: '10%' },
  ],
  // Knight (Horse): 2.5-step L-shape moves across open squares
  [
    { left: '35%', top: '90%' },
    { left: '25%', top: '50%' },
    { left: '45%', top: '30%' },
    { left: '55%', top: '70%' },
  ],
  // Bishop: diagonal moves across open squares
  [
    { left: '55%', top: '90%' },
    { left: '65%', top: '70%' },
    { left: '75%', top: '50%' },
  ],
]

function SparkleIcon({ className }) {
  return (
    <svg
      width="28"
      height="26"
      viewBox="0 0 28 26"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M16.048 9.84227L25.9954 6.23344L27.5 10.0063L17.1347 13.8612L23.3204 23.7855L19.8096 26L13.9582 16.7319L8.27399 26L4.67957 23.7855L10.8653 13.8612L0.5 10.0063L2.00464 6.23344L11.8684 9.84227V0H16.048V9.84227Z"
        fill="currentColor"
      />
    </svg>
  )
}

function SmoothArrowIcon({ className }) {
  return (
    <svg
      width="40"
      height="32"
      viewBox="0 0 40 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M4 16H34M34 16L22 5M34 16L22 27"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function ChessDefs() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none' }} aria-hidden="true">
      <defs>
        <linearGradient id="chess3d-metal" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#08090a" />
          <stop offset=".19" stopColor="#34383a" />
          <stop offset=".38" stopColor="#777b7d" />
          <stop offset=".52" stopColor="#292d2f" />
          <stop offset=".78" stopColor="#090a0b" />
          <stop offset="1" stopColor="#424648" />
        </linearGradient>
        <linearGradient id="chess3d-dark" x1="0" y1="0" x2=".8" y2="1">
          <stop stopColor="#55595b" />
          <stop offset=".25" stopColor="#202426" />
          <stop offset=".7" stopColor="#08090a" />
          <stop offset="1" stopColor="#34383a" />
        </linearGradient>
        <linearGradient id="chess3d-shine" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#090a0b" />
          <stop offset=".3" stopColor="#686d70" />
          <stop offset=".48" stopColor="#303437" />
          <stop offset=".8" stopColor="#090a0b" />
          <stop offset="1" stopColor="#45494b" />
        </linearGradient>
        <radialGradient id="chess3d-ball" cx="32%" cy="25%" r="75%">
          <stop stopColor="#929698" />
          <stop offset=".22" stopColor="#44494b" />
          <stop offset=".58" stopColor="#151719" />
          <stop offset="1" stopColor="#050607" />
        </radialGradient>
        <linearGradient id="chess3d-base" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#666b6d" />
          <stop offset=".16" stopColor="#292d30" />
          <stop offset=".48" stopColor="#090a0b" />
          <stop offset=".78" stopColor="#202426" />
          <stop offset="1" stopColor="#55595b" />
        </linearGradient>
        <filter id="chess3d-shadow" x="-30%" y="-30%" width="160%" height="170%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
        <g id="chess3d-baseShape">
          <ellipse cx="60" cy="184" rx="48" ry="5" fill="#000" opacity=".25" filter="url(#chess3d-shadow)" />
          <path d="M12 172 C14 165 26 161 38 160 C42 154 49 151 60 151 C71 151 78 154 82 160 C94 161 106 165 108 172 L106 181 C92 187 28 187 14 181Z" fill="url(#chess3d-base)" />
          <path d="M16 173 C29 166 91 166 104 173" fill="none" stroke="#74797b" strokeWidth="2" opacity=".55" />
          <path d="M22 180 C36 184 84 184 98 180" fill="none" stroke="#050607" strokeWidth="3" />
          <path d="M30 160 C34 151 46 147 60 147 C74 147 86 151 90 160 C81 165 39 165 30 160Z" fill="url(#chess3d-shine)" />
          <path d="M38 153 C45 148 75 148 82 153" fill="none" stroke="#74797b" strokeWidth="1.5" opacity=".5" />
        </g>
        <symbol id="chess3d-king" viewBox="0 0 120 190">
          <use href="#chess3d-baseShape" />
          <path d="M39 148 C47 128 49 106 49 82 C49 75 44 69 43 65 L77 65 C76 71 71 76 71 82 C71 106 73 128 81 148 C70 154 50 154 39 148Z" fill="url(#chess3d-metal)" />
          <path d="M46 141 C52 116 52 93 52 81" fill="none" stroke="#858a8c" strokeWidth="2" opacity=".4" />
          <path d="M36 65 C36 59 46 55 60 55 C74 55 84 59 84 65 C84 72 74 75 60 75 C46 75 36 72 36 65Z" fill="url(#chess3d-shine)" />
          <path d="M43 60 C51 55 69 55 77 60" fill="none" stroke="#8c9193" strokeWidth="2" opacity=".6" />
          <path d="M43 56 C40 45 44 33 49 27 L71 27 C76 33 80 45 77 56 C68 64 52 64 43 56Z" fill="url(#chess3d-dark)" />
          <circle cx="60" cy="23" r="12" fill="url(#chess3d-ball)" />
          <path d="M56 2 H64 V13 H76 V20 H64 V34 H56 V20 H44 V13 H56Z" fill="url(#chess3d-metal)" />
          <path d="M58 3 H62 V13" fill="none" stroke="#b0b4b6" strokeWidth="1.4" opacity=".5" />
        </symbol>
        <symbol id="chess3d-queen" viewBox="0 0 120 190">
          <use href="#chess3d-baseShape" />
          <path d="M39 148 C47 128 49 105 49 83 C49 76 44 70 43 65 H77 C76 72 71 77 71 83 C71 105 73 128 81 148 C70 154 50 154 39 148Z" fill="url(#chess3d-metal)" />
          <path d="M36 65 C36 59 46 55 60 55 C74 55 84 59 84 65 C84 72 74 75 60 75 C46 75 36 72 36 65Z" fill="url(#chess3d-shine)" />
          <path d="M43 56 C38 48 38 36 43 29 L51 38 L60 24 L69 38 L77 29 C82 36 82 48 77 56 C68 64 52 64 43 56Z" fill="url(#chess3d-dark)" />
          <path d="M42 39 L49 45 M78 39 L71 45 M60 29 L60 48" stroke="#83888a" strokeWidth="1.5" opacity=".5" fill="none" />
          <circle cx="60" cy="21" r="9" fill="url(#chess3d-ball)" />
        </symbol>
        <symbol id="chess3d-bishop" viewBox="0 0 120 190">
          <use href="#chess3d-baseShape" />
          <path d="M39 148 C47 128 49 105 49 83 C49 76 44 70 43 65 H77 C76 72 71 77 71 83 C71 105 73 128 81 148 C70 154 50 154 39 148Z" fill="url(#chess3d-metal)" />
          <path d="M36 65 C36 59 46 55 60 55 C74 55 84 59 84 65 C84 72 74 75 60 75 C46 75 36 72 36 65Z" fill="url(#chess3d-shine)" />
          <path d="M60 20 C53 34 42 45 42 51 C42 63 50 69 60 69 C70 69 78 63 78 51 C78 45 67 34 60 20Z" fill="url(#chess3d-dark)" />
          <path d="M60 26 C56 37 50 45 50 51" stroke="#888d8f" strokeWidth="2" opacity=".55" fill="none" />
          <circle cx="60" cy="19" r="4" fill="url(#chess3d-ball)" />
          <path d="M51 35 L68 54" stroke="#08090a" strokeWidth="3" opacity=".9" />
        </symbol>
        <symbol id="chess3d-knight" viewBox="0 0 120 190">
          <use href="#chess3d-baseShape" />
          {/* Collar */}
          <path d="M36 148 C36 142 46 138 60 138 C74 138 84 142 84 148 C84 154 74 157 60 157 C46 157 36 154 36 148Z" fill="url(#chess3d-shine)" />
          {/* Sculpted Horse Neck & Head */}
          <path
            d="M40 144 C40 122 44 104 42 88 C36 88 28 92 24 88 C20 84 22 76 28 69 C34 62 40 56 44 46 L46 28 L55 37 C62 36 72 40 78 52 C85 66 86 88 82 114 C80 126 80 136 80 144 C70 149 50 149 40 144Z"
            fill="url(#chess3d-dark)"
          />
          {/* Metallic Front/Chest Highlight */}
          <path
            d="M42 144 C44 124 48 106 46 88 C52 86 58 88 62 96 C66 106 66 124 64 146 C55 148 47 147 42 144Z"
            fill="url(#chess3d-metal)"
          />
          {/* Mane Ridge Highlight */}
          <path
            d="M55 37 C65 44 74 58 78 78 C81 94 80 112 77 132"
            fill="none"
            stroke="#8a8f91"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.55"
          />
          {/* Eye & Bridle Detail */}
          <circle cx="43" cy="61" r="2.6" fill="#c1c5c6" />
          <path d="M27 83 C32 82 36 80 39 77" fill="none" stroke="#8a8f91" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
        </symbol>
        <symbol id="chess3d-rook" viewBox="0 0 120 190">
          <use href="#chess3d-baseShape" />
          <path d="M39 148 C47 128 49 105 49 83 C49 76 44 70 43 65 H77 C76 72 71 77 71 83 C71 105 73 128 81 148 C70 154 50 154 39 148Z" fill="url(#chess3d-metal)" />
          <path d="M36 65 C36 59 46 55 60 55 C74 55 84 59 84 65 C84 72 74 75 60 75 C46 75 36 72 36 65Z" fill="url(#chess3d-shine)" />
          <path d="M40 55 L40 28 Q40 25 44 25 H50 V36 H56 V24 H64 V36 H70 V25 H76 Q80 25 80 28 V55 C70 62 50 62 40 55Z" fill="url(#chess3d-dark)" />
          <path d="M43 30 V51 M57 29 V50 M73 30 V51" stroke="#777d80" strokeWidth="2" opacity=".5" />
          <path d="M40 54 Q60 62 80 54" fill="none" stroke="#858a8d" strokeWidth="2" />
        </symbol>
        <symbol id="chess3d-pawn" viewBox="0 0 120 190">
          <use href="#chess3d-baseShape" />
          <path d="M39 148 C47 128 49 105 49 83 C49 76 44 70 43 65 H77 C76 72 71 77 71 83 C71 105 73 128 81 148 C70 154 50 154 39 148Z" fill="url(#chess3d-metal)" />
          <path d="M36 65 C36 59 46 55 60 55 C74 55 84 59 84 65 C84 72 74 75 60 75 C46 75 36 72 36 65Z" fill="url(#chess3d-shine)" />
          <path d="M48 56 C48 48 52 41 55 37 C52 32 50 27 50 22 C50 11 70 11 70 22 C70 27 68 32 65 37 C68 41 72 48 72 56 C66 63 54 63 48 56Z" fill="url(#chess3d-dark)" />
          <circle cx="60" cy="19" r="17" fill="url(#chess3d-ball)" />
          <ellipse cx="54" cy="13" rx="6" ry="3" fill="#a6abad" opacity=".2" />
        </symbol>
      </defs>
    </svg>
  )
}

function ChessPieceGlyph({ type, className }) {
  return (
    <svg viewBox="0 0 120 190" className={className} aria-hidden="true">
      <use href={`#chess3d-${type}`} />
    </svg>
  )
}

function CtaCard({ className }) {
  const router = useRouter()
  const { t } = useLanguage()
  return (
    <button
      type="button"
      onClick={() => authNavigate(router, '/bot-builder')}
      className={`${styles.ctaCard} ${className || ''}`}
      style={{ border: 0, cursor: 'pointer' }}
    >
      <div className={styles.ctaIconWrap}>
        <SmoothArrowIcon className={styles.ctaIconStatic} />
        <div className={styles.ctaMarquee} aria-hidden="true">
          {Array.from({ length: 10 }).map((_, idx) => (
            <SmoothArrowIcon key={idx} className={styles.ctaIconMarquee} />
          ))}
        </div>
      </div>
      <span className={styles.ctaLabel}>
        {t('homeSections.plainEnglishTrading.ctaLine1', 'Explore')}
        <br />
        {t('homeSections.plainEnglishTrading.ctaLine2', 'the platform')}
      </span>
    </button>
  )
}

export default function PlainEnglishTrading() {
  const { t } = useLanguage()
  const FEATURE_CARDS = getFeatureCards(t)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const interval = setInterval(() => {
      setTick((prev) => prev + 1)
    }, 1800)
    return () => clearInterval(interval)
  }, [])

  // Move one piece at a time in sequence: tick 0 -> piece 0, tick 1 -> piece 1, tick 2 -> piece 2
  const activePositions = PIECE_PATHS.map((path, idx) => {
    const movesCount = Math.floor((tick + (2 - idx)) / 3)
    return path[movesCount % path.length]
  })

  return (
    <section className={styles.section} aria-labelledby="plain-english-heading">
      <ChessDefs />
      {/* Subtle monochrome grain & soft ambient glow */}
      <div className={styles.grainOverlay} aria-hidden="true" />
      <div className={styles.ambientGlow} aria-hidden="true" />

      <div className={styles.container}>
        <SectionHeader
          badge={t('homeSections.plainEnglishTrading.badge', 'MULTILINGUAL AI BOT BUILDER')}
          title1={t('homeSections.plainEnglishTrading.title1', 'Build bots in your language,')}
          title2={t('homeSections.plainEnglishTrading.title2', 'with zero code and real backtests')}
          description={t('homeSections.plainEnglishTrading.description', 'Describe your strategy in any supported language, fine-tune rules in the visual form, and let Lunar Wolf backtest it on real historical data.')}
        />

        {/* Desktop 10x5 Architectural Chess & Circuit Board */}
        <motion.div
          className={styles.desktopBoard}
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* 10x5 Background Grid */}
          <div className={styles.gridBackground} aria-hidden="true">
            {Array.from({ length: 50 }).map((_, index) => {
              const isTile = TILE_CELLS.has(index)
              const pieceType = STATIC_PIECES[index]
              const isLastCol = (index + 1) % 10 === 0
              const isLastRow = index >= 40
              return (
                <div
                  key={index}
                  className={`${styles.gridCell} ${isTile ? styles.investTile : ''} ${
                    isLastCol ? styles.noBorderRight : ''
                  } ${isLastRow ? styles.noBorderBottom : ''}`}
                >
                  {pieceType && <ChessPieceGlyph type={pieceType} className={styles.staticPiece} />}
                </div>
              )
            })}
          </div>

          {/* Gliding monochrome pieces */}
          <div className={styles.glidingLayer} aria-hidden="true">
            {activePositions.map((pos, idx) => (
              <div
                key={idx}
                className={styles.glidingPieceWrap}
                style={{ left: pos.left, top: pos.top }}
              >
                <ChessPieceGlyph
                  type={idx === 0 ? 'queen' : idx === 1 ? 'knight' : 'bishop'}
                  className={styles.glidingPiece}
                />
              </div>
            ))}
          </div>

          {/* Overlay Cards */}
          <div className={styles.cardsOverlay}>
            {FEATURE_CARDS.map((card) => (
              <div
                key={card.id}
                className={styles.cardSlot}
                style={{ gridColumnStart: card.colStart, gridRowStart: card.rowStart }}
              >
                <div className={styles.glassCard}>
                  <span className={styles.cardTopGlow} aria-hidden="true" />
                  <SparkleIcon className={styles.cardIcon} />
                  <p className={styles.cardText}>{card.text}</p>
                </div>
              </div>
            ))}

            <div
              className={styles.cardSlot}
              style={{ gridColumnStart: 1, gridRowStart: 4 }}
            >
              <CtaCard className={styles.desktopCta} />
            </div>
          </div>
        </motion.div>

        {/* Mobile / Tablet Responsive Grid */}
        <div className={styles.mobileGrid}>
          {FEATURE_CARDS.map((card, idx) => (
            <motion.div
              key={card.id}
              className={styles.mobileGlassCard}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
            >
              <span className={styles.cardTopGlow} aria-hidden="true" />
              <SparkleIcon className={styles.mobileCardIcon} />
              <p className={styles.mobileCardText}>{card.text}</p>
            </motion.div>
          ))}
          <CtaCard className={styles.mobileCta} />
        </div>
      </div>
    </section>
  )
}
