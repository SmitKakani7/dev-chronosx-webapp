"use client";
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';
import { LUNAR_INTELLIGENCE_CONTENT } from '../landingData';
import styles from './LunarIntelligenceSection.module.scss';
import shared from '../shared.module.scss';

// 40-bar realistic EUR/USD OHLC sequence (lower y = higher price, chart plot y: 12..144, volume: 152..180)
const OHLC_BARS = [
  { o: 126, c: 118, h: 113, l: 132, v: 18 },
  { o: 118, c: 110, h: 105, l: 122, v: 26 },
  { o: 110, c: 115, h: 107, l: 121, v: 15 },
  { o: 115, c: 124, h: 112, l: 130, v: 22 },
  { o: 124, c: 131, h: 121, l: 138, v: 24 },
  { o: 131, c: 127, h: 122, l: 136, v: 16 },
  { o: 127, c: 114, h: 109, l: 130, v: 32 },
  { o: 114, c: 104, h: 98, l: 118, v: 34 },
  { o: 104, c: 98, h: 92, l: 108, v: 28 },
  { o: 98, c: 106, h: 95, l: 112, v: 20 },
  { o: 106, c: 114, h: 102, l: 119, v: 22 },
  { o: 114, c: 119, h: 110, l: 125, v: 18 },
  { o: 119, c: 111, h: 106, l: 124, v: 26 },
  { o: 111, c: 102, h: 96, l: 115, v: 30 },
  { o: 102, c: 107, h: 98, l: 112, v: 17 },
  { o: 107, c: 96, h: 91, l: 110, v: 31 },
  { o: 96, c: 88, h: 83, l: 100, v: 35 },
  { o: 88, c: 94, h: 84, l: 99, v: 19 },
  { o: 94, c: 101, h: 90, l: 106, v: 21 },
  { o: 101, c: 92, h: 88, l: 105, v: 27 },
  { o: 92, c: 84, h: 78, l: 95, v: 33 },
  { o: 84, c: 87, h: 80, l: 92, v: 14 },
  { o: 87, c: 76, h: 71, l: 90, v: 36 },
  { o: 76, c: 69, h: 64, l: 80, v: 38 },
  { o: 69, c: 74, h: 66, l: 79, v: 20 },
  { o: 74, c: 80, h: 70, l: 85, v: 23 },
  { o: 80, c: 72, h: 67, l: 84, v: 29 },
  { o: 72, c: 62, h: 56, l: 75, v: 42 },
  { o: 62, c: 55, h: 50, l: 66, v: 44 },
  { o: 55, c: 61, h: 52, l: 65, v: 22 },
  { o: 61, c: 53, h: 48, l: 64, v: 34 },
  { o: 53, c: 44, h: 39, l: 56, v: 46 },
  { o: 44, c: 49, h: 41, l: 54, v: 21 },
  { o: 49, c: 39, h: 34, l: 52, v: 48 },
  { o: 39, c: 31, h: 26, l: 43, v: 52 },
  { o: 31, c: 36, h: 28, l: 41, v: 24 },
  { o: 36, c: 27, h: 21, l: 39, v: 49 },
  { o: 27, c: 21, h: 16, l: 30, v: 46 },
  { o: 21, c: 25, h: 18, l: 29, v: 22 },
  { o: 25, c: 18, h: 13, l: 28, v: 44 },
];

const PRICE_GRID = [
  { y: 20, label: '1.0940' },
  { y: 54, label: '1.0910' },
  { y: 88, label: '1.0880' },
  { y: 122, label: '1.0850' },
];

const TIME_TICKS = ['06:00', '08:30', '11:00', '13:30', '16:00', '18:30', '21:00'];

export default function LunarIntelligenceSection() {
  const [activeTab, setActiveTab] = useState(1);
  const pillars = LUNAR_INTELLIGENCE_CONTENT.pillars;
  const current = pillars[activeTab] || pillars[0];

  return (
    <section className={`${shared.section} ${styles.intelligenceSection}`}>
      <WolfSectionBackdrop orbPattern="center-halo" wolfMotif="pack-horizon" withSmoke />

      <div className="container-xl">
        <div className={styles.centeredHeader}>
          <span className={styles.eyebrow}>{LUNAR_INTELLIGENCE_CONTENT.badge}</span>
          <h2>
            {LUNAR_INTELLIGENCE_CONTENT.title1}{' '}
            <span>{LUNAR_INTELLIGENCE_CONTENT.title2}</span>
          </h2>
          <p>{LUNAR_INTELLIGENCE_CONTENT.description}</p>
        </div>

        {/* Transparent Frosted Terminal Directly Over the 3-Wolf Pack */}
        <div className={styles.showcaseFrame}>
          <div className={styles.tabsBar} role="tablist" aria-label="Lunar Wolf AI Trading Features">
            {pillars.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={activeTab === idx}
                onClick={() => setActiveTab(idx)}
                className={`${styles.tabBtn} ${activeTab === idx ? styles.tabBtnActive : ''}`}
              >
                <span className={styles.tabIndex}>0{idx + 1}</span>
                <div>
                  <strong>{item.label}</strong>
                  <span>{item.detail}</span>
                </div>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2 }}
              className={styles.consoleViewport}
            >
              {/* TradingView-style Pair Ticker & Live OHLC Bar */}
              <div className={styles.viewportTop}>
                <div className={styles.viewportTitle}>
                  <span className={styles.liveDot} />
                  <strong>EUR/USD · M30</strong>
                  <span className={styles.ohlcMeta}>
                    O <em>1.0864</em> H <em>1.0938</em> L <em>1.0842</em> C <em>1.0928</em>
                  </span>
                </div>
                <span className={styles.metricBadge}>
                  {activeTab === 0 ? 'AI CHAT · STRUCTURE QUERY' : activeTab === 1 ? 'BREAKOUT DETECTED' : 'BUY · 1:2.4 R:R'}
                </span>
              </div>

              {/* Real 40-Candle OHLC + Volume + Crosshair Market Chart */}
              <div className={styles.chartOpenWrap}>
                <div className={styles.chartPlotArea}>
                  <div className={styles.chartCanvasWrap}>
                    {activeTab === 1 && <div className={styles.scanLaserBeam} aria-hidden="true" />}

                    <svg className={styles.realChartSvg} viewBox="0 0 800 182" preserveAspectRatio="none" aria-hidden="true">
                      <defs>
                        <linearGradient id="bullVolGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#14d890" stopOpacity="0.48" />
                          <stop offset="100%" stopColor="#14d890" stopOpacity="0.06" />
                        </linearGradient>
                        <linearGradient id="emaRibbonFill" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#00b7ff" stopOpacity="0.14" />
                          <stop offset="100%" stopColor="#00b7ff" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {/* Trading Grid (Vertical Time + Horizontal Price) */}
                      {[114, 228, 342, 456, 570, 684].map((vx) => (
                        <line key={vx} x1={vx} y1="4" x2={vx} y2="146" stroke="rgba(129, 217, 255, 0.06)" strokeWidth="1" />
                      ))}
                      {PRICE_GRID.map((pt) => (
                        <line key={pt.label} x1="0" y1={pt.y} x2="800" y2={pt.y} stroke="rgba(129, 217, 255, 0.08)" strokeDasharray="3 4" />
                      ))}

                      {/* Volume Divider Line */}
                      <line x1="0" y1="146" x2="800" y2="146" stroke="rgba(129, 217, 255, 0.1)" />

                      {/* Live Current Price Dotted Line + Crosshair */}
                      <line x1="0" y1="18" x2="800" y2="18" stroke="rgba(20, 216, 144, 0.45)" strokeDasharray="4 4" />
                      <line x1="542" y1="4" x2="542" y2="146" stroke="rgba(129, 217, 255, 0.24)" strokeDasharray="3 3" />

                      {/* Breakout Resistance Trendline (Visible on AI Chart Scanner) */}
                      {activeTab === 1 && (
                        <line x1="160" y1="96" x2="770" y2="32" stroke="rgba(129, 217, 255, 0.55)" strokeDasharray="5 4" strokeWidth="1.2" />
                      )}

                      {/* Dual Moving Averages (EMA 20 & EMA 50) */}
                      <path
                        d="M 10 124 C 150 112, 280 108, 410 92 C 540 76, 660 56, 790 36 L 790 146 L 10 146 Z"
                        fill="url(#emaRibbonFill)"
                      />
                      <path
                        d="M 10 124 C 150 112, 280 108, 410 92 C 540 76, 660 56, 790 36"
                        fill="none"
                        stroke="rgba(129, 217, 255, 0.72)"
                        strokeWidth="1.4"
                      />
                      <path
                        d="M 10 118 C 140 104, 270 98, 400 80 C 530 64, 650 42, 790 20"
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth="1.25"
                        strokeDasharray="2 3"
                      />

                      {/* 40 Realistic Candlesticks + Volume Bars */}
                      {OHLC_BARS.map((bar, idx) => {
                        const x = 14 + idx * 19.7;
                        const bull = bar.c < bar.o;
                        const bodyTop = Math.min(bar.o, bar.c);
                        const bodyH = Math.max(3, Math.abs(bar.o - bar.c));
                        const fill = bull ? '#14d890' : '#f4556a';
                        const wick = bull ? '#34eba8' : '#fb7185';
                        const volH = bar.v * 0.62;
                        return (
                          <g key={idx}>
                            <line x1={x} y1={bar.h} x2={x} y2={bar.l} stroke={wick} strokeWidth="1.15" />
                            <rect
                              x={x - 3.8}
                              y={bodyTop}
                              width="7.6"
                              height={bodyH}
                              rx="1"
                              fill={fill}
                            />
                            <rect
                              x={x - 3.4}
                              y={180 - volH}
                              width="6.8"
                              height={volH}
                              rx="1"
                              fill={bull ? 'url(#bullVolGrad)' : 'rgba(244, 85, 106, 0.28)'}
                            />
                          </g>
                        );
                      })}

                      {/* Signal Node Marker */}
                      <circle cx="542" cy="58" r="9" fill="rgba(20, 216, 144, 0.24)" />
                      <circle cx="542" cy="58" r="3.8" fill="#14d890" />
                    </svg>
                  </div>

                  <div className={styles.timeAxis}>
                    {TIME_TICKS.map((t) => (
                      <span key={t}>{t}</span>
                    ))}
                  </div>
                </div>

                {/* Right TradingView-Style Price Y-Axis */}
                <div className={styles.priceColumn}>
                  <span className={styles.livePriceTag}>1.0928</span>
                  <span>1.0910</span>
                  <span>1.0880</span>
                  <span className={styles.entryPriceTag}>1.0860</span>
                  <span className={styles.slPriceTag}>1.0842</span>
                </div>
              </div>

              <div className={styles.viewportStats}>
                {current.metrics.map((m) => (
                  <div key={m.k}>
                    <span>{m.k}</span>
                    <strong>{m.v}</strong>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
