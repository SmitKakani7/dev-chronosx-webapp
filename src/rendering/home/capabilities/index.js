"use client";
import React, { useState } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { navigateFeature } from '@/lib/authRedirect';
import styles from './capabilities.module.scss';
import SectionHeader from '@/components/sectionHeader';
import WolfSectionBackdrop from '@/components/wolfSectionBackdrop';

const HERO_CANDLES = [
  { cx: 28, y1: 84, y2: 124, y: 92, h: 24, color: '#EF4444', delay: 0.02, origin: '28px 116px' },
  { cx: 64, y1: 74, y2: 114, y: 82, h: 22, color: '#EF4444', delay: 0.08, origin: '64px 104px' },
  { cx: 100, y1: 58, y2: 98, y: 66, h: 24, color: '#34D399', delay: 0.14, origin: '100px 90px' },
  { cx: 136, y1: 44, y2: 84, y: 52, h: 24, color: '#34D399', delay: 0.2, origin: '136px 76px' },
  { cx: 172, y1: 30, y2: 70, y: 38, h: 24, color: '#34D399', delay: 0.26, origin: '172px 62px' },
  { cx: 208, y1: 14, y2: 54, y: 22, h: 24, color: '#34D399', delay: 0.32, origin: '208px 46px' },
];

export default function Capabilities() {
  const { t } = useLanguage();
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const router = useRouter();
  const [hoveredIndex, setHoveredIndex] = useState(null);

  return (
    <section className={styles.capabilitiesSection}>
      <WolfSectionBackdrop orbPattern="diagonal-tr" wolfMotif="emblem-subtle" />
      <div className="container">

        {/* Section Header */}
        <SectionHeader
          align="split"
          badge={t('homeSections.capabilities.badge', 'PLATFORM CAPABILITIES')}
          title1={t('homeSections.capabilities.title1', 'Six AI-Powered Tools:')}
          title2={t('homeSections.capabilities.title2', 'Get Smarter Trading on One Intelligence Platform')}
          description={t('homeSections.capabilities.description', 'Discover market opportunities, analyze charts, get AI insights, automate trades, manage risk, and test strategies with six powerful AI tools in one platform.')}
        />

        {/* Connected Cockpit Grid Container */}
        <div className={styles.cockpitContainer}>

          {/* Card 1: AI CHART SCANNER */}
          <div
            className={`${styles.cockpitCard} ${hoveredIndex === 0 ? styles.cardActive : ''} ${hoveredIndex !== null && hoveredIndex !== 0 ? styles.cardDimmed : ''}`}
            onMouseEnter={() => setHoveredIndex(0)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => router.push('/ai-chart-scanner')}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                router.push('/ai-chart-scanner');
              }
            }}
          >
            <div className={styles.cardTwoPartSplit}>
              {/* Left Side: Metadata & Description */}
              <div className={styles.cardLeftData}>
                <div className={styles.cardHeaderMeta}>
                  <div className={styles.topRowHeader}>
                    <div className={styles.capLabelRow}>
                      <span className={styles.watermarkNum}>01</span>
                    </div>
                  </div>
                  <h3>{t('homeSections.capabilities.card1Title', 'AI CHART SCANNER')}</h3>
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.cardDesc}>
                    {t('homeSections.capabilities.card1Desc', 'Scans live markets, detects chart patterns, and highlights trading opportunities worth reviewing.')}
                  </p>
                </div>

              </div>

              {/* Right Side: Interactive Animation Box (Candlestick / Signal Box) */}
              <div className={styles.cardRightAnim}>
                <div className={`${styles.widgetBox} ${hoveredIndex === 0 ? styles.widgetActive : ''}`}>
                  <div className={styles.widgetTopRow}>
                    <span className={styles.tickerText}>{t('homeSections.capabilities.tickerText', 'XAU/USD · 1H')}</span>
                    <span className={styles.proTag}>{t('homeSections.capabilities.buySellPro', 'BUY/SELL · PRO')}</span>
                  </div>

                  <div className={styles.candlestickArea}>
                    {/* Floating BUY Badge */}
                    <div className={`${styles.buyBadge} ${hoveredIndex === 0 ? styles.buyBadgeActive : ''}`}>
                      {t('homeSections.capabilities.buyBadge', 'BUY · 0.94')}
                      <span className={styles.beaconDot}></span>
                    </div>

                    <svg viewBox="0 0 240 135" className={styles.candleSvg}>
                      {hoveredIndex === 0 ? (
                        <g>
                          <motion.path
                            d="M 28 104 Q 90 84 152 50 T 208 24"
                            fill="none"
                            stroke="#81D9FF"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.55, ease: "easeOut" }}
                            filter="drop-shadow(0 0 10px rgba(0, 183, 255, 0.95))"
                          />

                          {HERO_CANDLES.map((c) => (
                            <g key={c.cx} className={styles.growingCandle}>
                              <line x1={c.cx} y1={c.y1} x2={c.cx} y2={c.y2} stroke={c.color} strokeWidth="1.5" />
                              <motion.rect
                                x={c.cx - 6}
                                y={c.y}
                                width="12"
                                height={c.h}
                                fill={c.color}
                                rx="2"
                                initial={{ scaleY: 0.3 }}
                                animate={{ scaleY: 1 }}
                                transition={{ duration: 0.35, delay: c.delay }}
                                style={{ transformOrigin: c.origin }}
                              />
                            </g>
                          ))}

                          <circle cx="208" cy="24" r="5" fill="#81D9FF" />
                          <circle cx="208" cy="24" r="2.5" fill="#FFFFFF" />
                        </g>
                      ) : (
                        <g>
                          <path
                            d="M 28 106 L 90 92 L 152 74 L 208 52"
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.2)"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle cx="208" cy="52" r="3" fill="rgba(255, 255, 255, 0.4)" />
                        </g>
                      )}
                    </svg>

                    <div className={styles.widgetFooterMeta}>
                      {t('homeSections.capabilities.noRepaint', '0 REPAINT · 0 LAG · ALL TFS')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 2: AI MARKET ASSISTANT */}
          <div
            className={`${styles.cockpitCard} ${hoveredIndex === 1 ? styles.cardActive : ''} ${hoveredIndex !== null && hoveredIndex !== 1 ? styles.cardDimmed : ''}`}
            onMouseEnter={() => setHoveredIndex(1)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => router.push('/ai-market-assistant')}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                router.push('/ai-market-assistant');
              }
            }}
          >
            <div className={styles.cardTwoPartSplit}>
              {/* Left Side: Metadata & Description */}
              <div className={styles.cardLeftData}>
                <div className={styles.cardHeaderMeta}>
                  <div className={styles.topRowHeader}>
                    <div className={styles.capLabelRow}>
                      <span className={styles.watermarkNum}>02</span>
                    </div>
                  </div>
                  <h3>{t('homeSections.capabilities.card2Title', 'AI MARKET ASSISTANT')}</h3>
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.cardDesc}>
                    {t('homeSections.capabilities.card2Desc', 'Ask questions about trading setups and get AI-powered answers based on live market data.')}
                  </p>
                </div>
              </div>

              {/* Right Side: Interactive Animation Box (Live Conviction Heat List) */}
              <div className={styles.cardRightAnim}>
                <div className={`${styles.widgetBox} ${hoveredIndex === 1 ? styles.widgetActive : ''}`}>
                  <div className={styles.widgetTopRow}>
                    <div className={styles.liveTag}>
                      <span className={styles.goldBeacon}></span>
                      {t('homeSections.capabilities.liveConviction', 'LIVE CONVICTION')}
                    </div>
                    <span className={styles.subMeta}>{t('homeSections.capabilities.pairsScanned', '1,000+ PAIRS SCANNED')}</span>
                  </div>

                  <div className={styles.convictionList}>
                    {[
                      { rank: '01', sym: 'XAU/USD', score: 96, width: '96%' },
                      { rank: '02', sym: 'EUR/USD', score: 89, width: '89%' },
                      { rank: '03', sym: 'GBP/USD', score: 78, width: '78%' },
                      { rank: '04', sym: 'USD/JPY', score: 64, width: '64%' }
                    ].map((item, i) => (
                      <div key={i} className={styles.convRow}>
                        <span className={styles.rankNum}>{item.rank}</span>
                        <span className={styles.symText}>{item.sym}</span>
                        <div className={styles.trackBar}>
                          <motion.div
                            className={styles.fillBar}
                            animate={{
                              width: hoveredIndex === 1 ? item.width : `${parseInt(item.width) - 10}%`,
                              background: hoveredIndex === 1
                                ? 'linear-gradient(90deg, #00B7FF 0%, #81D9FF 100%)'
                                : 'rgba(255, 255, 255, 0.18)',
                              boxShadow: hoveredIndex === 1 ? '0 0 14px rgba(0, 183, 255, 0.7)' : 'none'
                            }}
                            transition={{ duration: 0.45, ease: "easeOut" }}
                          />
                        </div>
                        <span className={`${styles.scoreText} ${hoveredIndex === 1 ? styles.scoreActive : ''}`}>
                          {item.score}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 3: RISK MANAGEMENT */}
          <div
            className={`${styles.cockpitCard} ${hoveredIndex === 2 ? styles.cardActive : ''} ${hoveredIndex !== null && hoveredIndex !== 2 ? styles.cardDimmed : ''}`}
            onMouseEnter={() => setHoveredIndex(2)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => router.push('/ai-risk-management')}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                router.push('/ai-risk-management');
              }
            }}
          >
            <div className={styles.cardTwoPartSplit}>
              <div className={styles.cardLeftData}>
                <div className={styles.cardHeaderMeta}>
                  <div className={styles.topRowHeader}>
                    <div className={styles.capLabelRow}>
                      <span className={styles.watermarkNum}>03</span>
                    </div>
                  </div>
                  <h3>{t('homeSections.capabilities.card5Title', 'RISK MANAGEMENT')}</h3>
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.cardDesc}>
                    {t('homeSections.capabilities.card5Desc', 'Manage trade risk with ATR-based buffers, smart lot sizing, and AI-powered pre-trade checks.')}
                  </p>
                </div>
              </div>

              <div className={styles.cardRightAnim}>
                <div className={`${styles.widgetBox} ${hoveredIndex === 2 ? styles.widgetActive : ''}`}>
                  <div className={styles.widgetTopRow}>
                    <span className={styles.equityLabel}>{t('homeSections.capabilities.preTradeAudit', 'PRE-TRADE AUDIT · 14-ATR')}</span>
                    <span className={styles.sampleBadge}>{t('homeSections.capabilities.score', 'SCORE 86')}</span>
                  </div>

                  <div className={styles.equityArea} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <svg viewBox="0 0 240 130" className={styles.equitySvg} style={{ width: '100%', height: '100%' }}>
                      <defs>
                        <linearGradient id="riskGaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#00B7FF" />
                          <stop offset="40%" stopColor="#facc15" />
                          <stop offset="72%" stopColor="#f97316" />
                          <stop offset="100%" stopColor="#ef4444" />
                        </linearGradient>
                      </defs>

                      {/* Grey Background Track */}
                      <path
                        d="M 30 102 A 90 90 0 0 1 210 102"
                        fill="none"
                        stroke={isLight ? 'rgba(15, 23, 42, 0.14)' : 'rgba(255, 255, 255, 0.14)'}
                        strokeWidth="14"
                        strokeLinecap="butt"
                        strokeDasharray="67 4"
                      />

                      {/* Colored Arc: 0 when idle (all grey), fills up to needle on hover */}
                      <motion.path
                        d="M 30 102 A 90 90 0 0 1 210 102"
                        fill="none"
                        stroke="url(#riskGaugeGrad)"
                        strokeWidth="14"
                        strokeLinecap="butt"
                        initial={{ pathLength: 0 }}
                        animate={{ pathLength: hoveredIndex === 2 ? 0.67 : 0 }}
                        transition={{ duration: 0.75, ease: 'easeOut' }}
                      />

                      {/* Segment divider ticks */}
                      {[45, 90, 135].map((deg) => {
                        const rad = (deg * Math.PI) / 180;
                        const x1 = 120 - Math.cos(rad) * 82;
                        const y1 = 102 - Math.sin(rad) * 82;
                        const x2 = 120 - Math.cos(rad) * 98;
                        const y2 = 102 - Math.sin(rad) * 98;
                        return (
                          <line
                            key={deg}
                            x1={x1}
                            y1={y1}
                            x2={x2}
                            y2={y2}
                            stroke="#040709"
                            strokeWidth="3.5"
                          />
                        );
                      })}

                      {/* Low / High labels */}
                      <text x="16" y="122" fill="#00B7FF" fontSize="9.5" fontWeight="700">{t('homeSections.capabilities.low', 'LOW')}</text>
                      <text x="196" y="122" fill="#ef4444" fontSize="9.5" fontWeight="700">{t('homeSections.capabilities.high', 'HIGH')}</text>

                      {/* Needle pivoted at exact (120, 102) */}
                      <g transform="translate(120, 102)">
                        <motion.g
                          initial={{ rotate: -90 }}
                          animate={{ rotate: hoveredIndex === 2 ? 30 : -90 }}
                          transition={{ duration: 0.75, type: 'spring', stiffness: 110, damping: 14 }}
                        >
                          <circle cx="0" cy="0" r="76" fill="transparent" />
                          <polygon
                            points="0,-74 -4,0 4,0"
                            fill={isLight ? '#334155' : '#FFFFFF'}
                            filter={isLight ? 'drop-shadow(0 0 4px rgba(15,23,42,0.25))' : 'drop-shadow(0 0 6px rgba(255,255,255,0.8))'}
                          />
                        </motion.g>
                      </g>
                      <circle cx="120" cy="102" r="8" fill="#0f203b" stroke="#00B7FF" strokeWidth="2.5" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: AI BOT BUILDER */}
          <div
            className={`${styles.cockpitCard} ${hoveredIndex === 3 ? styles.cardActive : ''} ${hoveredIndex !== null && hoveredIndex !== 3 ? styles.cardDimmed : ''}`}
            onMouseEnter={() => setHoveredIndex(3)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => router.push('/ai-trading-bot-builder')}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                router.push('/ai-trading-bot-builder');
              }
            }}
          >
            <div className={styles.cardTwoPartSplit}>
              <div className={styles.cardLeftData}>
                <div className={styles.cardHeaderMeta}>
                  <div className={styles.topRowHeader}>
                    <div className={styles.capLabelRow}>
                      <span className={styles.watermarkNum}>04</span>
                    </div>
                  </div>
                  <h3>{t('homeSections.capabilities.card3Title', 'AI BOT BUILDER')}</h3>
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.cardDesc}>
                    {t('homeSections.capabilities.card3Desc', 'Build trading bots by describing your rules, backtesting strategies, and automating trades without coding.')}
                  </p>
                </div>
              </div>

              <div className={styles.cardRightAnim}>
                <div className={`${styles.widgetBox} ${hoveredIndex === 3 ? styles.widgetActive : ''}`}>
                  <div className={styles.widgetTopRow}>
                    <span className={styles.equityLabel}>{t('homeSections.capabilities.botLogic', 'BOT LOGIC · AUTOMATED')}</span>
                    <span className={styles.sampleBadge}>{t('homeSections.capabilities.active', 'ACTIVE')}</span>
                  </div>

                  <div className={styles.equityArea}>
                    <svg viewBox="0 0 240 110" className={styles.equitySvg}>
                      <defs>
                        <linearGradient id="botZigZagGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#00B7FF" stopOpacity="0.32" />
                          <stop offset="100%" stopColor="#00B7FF" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {hoveredIndex === 3 ? (
                        <g>
                          <motion.path
                            d="M 15 90 L 45 68 L 72 80 L 105 55 L 135 66 L 168 38 L 198 46 L 228 16 L 228 102 L 15 102 Z"
                            fill="url(#botZigZagGrad)"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.6 }}
                          />
                          <motion.path
                            d="M 15 90 L 45 68 L 72 80 L 105 55 L 135 66 L 168 38 L 198 46 L 228 16"
                            fill="none"
                            stroke="#00B7FF"
                            strokeWidth="2.4"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.85, ease: 'easeOut' }}
                            filter="drop-shadow(0 0 8px rgba(0, 183, 255, 0.9))"
                          />
                          {[
                            [15, 90, 0.05],
                            [45, 68, 0.16],
                            [72, 80, 0.27],
                            [105, 55, 0.38],
                            [135, 66, 0.49],
                            [168, 38, 0.60],
                            [198, 46, 0.71],
                            [228, 16, 0.82],
                          ].map(([cx, cy, delay], i) => (
                            <motion.circle
                              key={i}
                              cx={cx}
                              cy={cy}
                              r={i === 7 ? 4.5 : 3.4}
                              fill={i === 7 ? '#FFFFFF' : '#00B7FF'}
                              initial={{ scale: 0, opacity: 0 }}
                              animate={{ scale: 1, opacity: 1 }}
                              transition={{ duration: 0.25, delay }}
                              filter="drop-shadow(0 0 6px #81D9FF)"
                            />
                          ))}
                        </g>
                      ) : (
                        <g>
                          <path
                            d="M 15 90 L 45 68 L 72 80 L 105 55 L 135 66 L 168 38 L 198 46 L 228 16"
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.2)"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                          {[
                            [15, 90],
                            [45, 68],
                            [72, 80],
                            [105, 55],
                            [135, 66],
                            [168, 38],
                            [198, 46],
                            [228, 16],
                          ].map(([cx, cy], i) => (
                            <circle key={i} cx={cx} cy={cy} r="2.5" fill="rgba(255, 255, 255, 0.35)" />
                          ))}
                        </g>
                      )}
                    </svg>

                    <motion.div
                      className={styles.statBoxesRow}
                      animate={hoveredIndex === 3 ? { y: [6, 0], opacity: 1 } : { opacity: 0.7 }}
                      transition={{ duration: 0.35, delay: 0.2 }}
                    >
                      <div className={`${styles.statPill} ${hoveredIndex === 3 ? styles.statPillActive : ''}`}>
                        <span className={styles.statTitle}>{t('homeSections.capabilities.win', 'WIN')}</span>
                        <span className={styles.statNum}>68%</span>
                      </div>
                      <div className={`${styles.statPill} ${hoveredIndex === 3 ? styles.statPillActive : ''}`}>
                        <span className={styles.statTitle}>PF</span>
                        <span className={styles.statNum}>2.14</span>
                      </div>
                      <div className={`${styles.statPill} ${hoveredIndex === 3 ? styles.statPillActive : ''}`}>
                        <span className={styles.statTitle}>{t('homeSections.capabilities.mode', 'MODE')}</span>
                        <span className={styles.statNum}>24/7</span>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 5: AI PAST TRADE ANALYZER */}
          <div
            className={`${styles.cockpitCard} ${hoveredIndex === 4 ? styles.cardActive : ''} ${hoveredIndex !== null && hoveredIndex !== 4 ? styles.cardDimmed : ''}`}
            onMouseEnter={() => setHoveredIndex(4)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => router.push('/ai-trade-advisor')}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                router.push('/ai-trade-advisor');
              }
            }}
          >
            <div className={styles.cardTwoPartSplit}>
              {/* Left Side: Metadata & Description */}
              <div className={styles.cardLeftData}>
                <div className={styles.cardHeaderMeta}>
                  <div className={styles.topRowHeader}>
                    <div className={styles.capLabelRow}>
                      <span className={styles.watermarkNum}>05</span>
                    </div>
                  </div>
                  <h3>{t('homeSections.capabilities.card6Title', 'AI PAST TRADE ANALYZER')}</h3>
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.cardDesc}>
                    {t('homeSections.capabilities.card6Desc', 'Analyze win rates, profit factors, and drawdowns to make informed trading decisions.')}
                  </p>
                </div>
              </div>

              {/* Right Side: Interactive Animation Box */}
              <div className={styles.cardRightAnim}>
                <div className={`${styles.widgetBox} ${hoveredIndex === 4 ? styles.widgetActive : ''}`}>
                  <div className={styles.widgetTopRow}>
                    <span className={styles.equityLabel}>{t('homeSections.capabilities.equityCurve', 'EQUITY CURVE · ILLUSTRATIVE')}</span>
                    <span className={styles.sampleBadge}>{t('homeSections.capabilities.sample', 'SAMPLE')}</span>
                  </div>

                  <div className={styles.equityArea}>
                    <svg viewBox="0 0 240 110" className={styles.equitySvg}>
                      <defs>
                        <linearGradient id="eqGlowGradGold" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#00B7FF" stopOpacity="0.4" />
                          <stop offset="60%" stopColor="#00B7FF" stopOpacity="0.1" />
                          <stop offset="100%" stopColor="#00B7FF" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      {hoveredIndex === 4 ? (
                        <g>
                          <motion.path
                            d="M 10 95 Q 50 86 90 76 T 150 48 T 205 32 T 232 20 L 232 108 L 10 108 Z"
                            fill="url(#eqGlowGradGold)"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: 0.18 }}
                          />

                          <motion.path
                            d="M 10 95 Q 50 86 90 76 T 150 48 T 205 32 T 232 20"
                            fill="none"
                            stroke="#81D9FF"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.65, ease: "easeOut" }}
                            filter="drop-shadow(0 0 10px rgba(0, 183, 255, 0.95))"
                          />

                          <motion.circle
                            cx="232"
                            cy="20"
                            r="5.5"
                            fill="#FFFFFF"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.3, delay: 0.55 }}
                            filter="drop-shadow(0 0 8px #81D9FF)"
                          />
                        </g>
                      ) : (
                        <g>
                          <path
                            d="M 10 95 Q 50 86 90 76 T 150 48"
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.2)"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle cx="150" cy="48" r="3" fill="rgba(255, 255, 255, 0.4)" />
                        </g>
                      )}
                    </svg>

                    <motion.div
                      className={styles.statBoxesRow}
                      animate={hoveredIndex === 4 ? { y: [6, 0], opacity: 1 } : { opacity: 0.7 }}
                      transition={{ duration: 0.35, delay: 0.2 }}
                    >
                      <div className={`${styles.statPill} ${hoveredIndex === 4 ? styles.statPillActive : ''}`}>
                        <span className={styles.statTitle}>{t('homeSections.capabilities.win', 'WIN')}</span>
                        <span className={styles.statNum}>64%</span>
                      </div>
                      <div className={`${styles.statPill} ${hoveredIndex === 4 ? styles.statPillActive : ''}`}>
                        <span className={styles.statTitle}>{t('homeSections.capabilities.maxDd', 'MAX DD')}</span>
                        <span className={styles.statNum}>-8.2%</span>
                      </div>
                      <div className={`${styles.statPill} ${hoveredIndex === 4 ? styles.statPillActive : ''}`}>
                        <span className={styles.statTitle}>{t('homeSections.capabilities.trades', 'TRADES')}</span>
                        <span className={styles.statNum}>124</span>
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Card 6: AI TRADING SIGNAL */}
          <div
            className={`${styles.cockpitCard} ${hoveredIndex === 5 ? styles.cardActive : ''} ${hoveredIndex !== null && hoveredIndex !== 5 ? styles.cardDimmed : ''}`}
            onMouseEnter={() => setHoveredIndex(5)}
            onMouseLeave={() => setHoveredIndex(null)}
            onClick={() => router.push('/ai-trading-signal')}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                router.push('/ai-trading-signal');
              }
            }}
          >
            <div className={styles.cardTwoPartSplit}>
              {/* Left Side: Metadata & Description */}
              <div className={styles.cardLeftData}>
                <div className={styles.cardHeaderMeta}>
                  <div className={styles.topRowHeader}>
                    <div className={styles.capLabelRow}>
                      <span className={styles.watermarkNum}>06</span>
                    </div>
                  </div>
                  <h3>{t('homeSections.capabilities.card4Title', 'AI TRADING SIGNAL')}</h3>
                </div>

                <div className={styles.cardFooter}>
                  <p className={styles.cardDesc}>
                    {t('homeSections.capabilities.card4Desc', 'Track live trading setups and follow proven strategy playbooks with confidence.')}
                  </p>
                </div>
              </div>

              {/* Right Side: Interactive Animation Box */}
              <div className={styles.cardRightAnim}>
                <div className={`${styles.widgetBox} ${hoveredIndex === 5 ? styles.widgetActive : ''}`}>
                  <div className={styles.widgetTopRow}>
                    <span className={styles.resLabel}>{t('homeSections.capabilities.resistanceBreak', 'RESISTANCE BREAK')}</span>
                    <span className={`${styles.momText} ${hoveredIndex === 5 ? styles.momActive : ''}`}>{t('homeSections.capabilities.mom', 'MOM 0.86')}</span>
                  </div>

                  <div className={styles.breakoutArea}>
                    <div className={styles.resLevelMarker}>R · 142.50</div>

                    <svg viewBox="0 0 240 135" className={styles.breakoutSvg}>
                      <defs>
                        <linearGradient id="breakoutAreaGradGold" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#00B7FF" stopOpacity="0.35" />
                          <stop offset="60%" stopColor="#00B7FF" stopOpacity="0.1" />
                          <stop offset="100%" stopColor="#00B7FF" stopOpacity="0" />
                        </linearGradient>
                      </defs>

                      <line x1="6" y1="74" x2="234" y2="74" stroke="rgba(0, 183, 255, 0.45)" strokeDasharray="4 4" strokeWidth="1.2" />

                      {hoveredIndex === 5 ? (
                        <g>
                          <motion.path
                            d="M 12 110 L 68 102 L 120 74 Q 165 70 215 28 L 215 125 L 12 125 Z"
                            fill="url(#breakoutAreaGradGold)"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ duration: 0.5, delay: 0.15 }}
                          />

                          <motion.path
                            d="M 12 110 L 68 102 L 120 74 Q 165 70 215 28"
                            fill="none"
                            stroke="#81D9FF"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: 1 }}
                            transition={{ duration: 0.6, ease: "easeOut" }}
                            filter="drop-shadow(0 0 10px rgba(0, 183, 255, 0.95))"
                          />

                          <motion.circle
                            cx="120"
                            cy="74"
                            r="8"
                            fill="none"
                            stroke="#81D9FF"
                            strokeWidth="1.2"
                            initial={{ scale: 0.5, opacity: 0 }}
                            animate={{ scale: 1.5, opacity: [0, 0.8, 0] }}
                            transition={{ duration: 1.2, repeat: Infinity, ease: "easeOut" }}
                            style={{ transformOrigin: "120px 74px" }}
                          />
                          <motion.circle
                            cx="120"
                            cy="74"
                            r="4.5"
                            fill="#81D9FF"
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.3, delay: 0.28 }}
                          />

                          <motion.circle
                            cx="215"
                            cy="28"
                            r="5.5"
                            fill="#FFFFFF"
                            initial={{ scale: 0, opacity: 0 }}
                            animate={{ scale: 1, opacity: 1 }}
                            transition={{ duration: 0.3, delay: 0.52 }}
                            filter="drop-shadow(0 0 8px #81D9FF)"
                          />
                        </g>
                      ) : (
                        <g>
                          <path
                            d="M 12 110 L 68 102 L 120 74"
                            fill="none"
                            stroke="rgba(255, 255, 255, 0.2)"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <circle cx="120" cy="74" r="3" fill="rgba(255, 255, 255, 0.4)" />
                        </g>
                      )}
                    </svg>

                    <motion.div
                      className={`${styles.breakoutToast} ${hoveredIndex === 5 ? styles.toastActive : ''}`}
                      animate={hoveredIndex === 5 ? { y: [8, 0], opacity: 1 } : { opacity: 0.6 }}
                      transition={{ duration: 0.35, delay: 0.2 }}
                    >
                      <span className={styles.arrowIcon}>↗</span>
                      <div className={styles.toastText}>
                        XAU/USD breakout <span>142.50 → 145.20</span> +1.9%
                      </div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
