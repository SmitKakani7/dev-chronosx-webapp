import React from 'react';
import { BODY_WIDTH, CANDLES, CHART, DATE_TICKS, MARKET, PLOT, PRICE_TICKS, SWINGS, formatPrice } from './chartLesson';
import styles from './lessonChart.module.scss';

// Candles already on the chart when the replay starts, so the frame is never empty.
const HISTORY = 5;
const TAG_HEIGHT = 16;

/** A bar replay of real candles. `progress` runs from 0 to 1; later candles stay hidden until reached. */
export default function LessonChart({ progress }) {
  const head = HISTORY + progress * (CANDLES.length - HISTORY);
  const last = CANDLES[Math.min(CANDLES.length, Math.ceil(head)) - 1];
  const tone = last.isUp ? styles.up : styles.down;

  return (
    <div className={styles.chart}>
      <div className={styles.legend}>
        <strong>{MARKET.symbol}</strong>
        <span>{MARKET.interval}</span>
        <span className={styles.period}>{MARKET.period}</span>
        <span className={styles.prices}>
          {Object.entries(last.prices).map(([key, price]) => (
            <span key={key}>{key} <b className={tone}>{formatPrice(price)}</b></span>
          ))}
        </span>
      </div>
      <svg viewBox={`0 0 ${CHART.width} ${CHART.height}`} role="img" aria-label="EUR/USD four-hour chart: an uptrend marked with higher highs and higher lows">
        {PRICE_TICKS.map(({ label, y }) => (
          <g key={label}>
            <line x1="0" x2={PLOT.width} y1={y} y2={y} className={styles.gridline} />
            <text x={CHART.width} y={y} dy="0.35em" textAnchor="end" className={styles.axis}>{label}</text>
          </g>
        ))}
        {DATE_TICKS.map(({ label, x }) => (
          <g key={label}>
            <line x1={x} x2={x} y1="0" y2={PLOT.height} className={styles.gridline} />
            <text x={x} y={CHART.height - 5} textAnchor="middle" className={styles.axis}>{label}</text>
          </g>
        ))}
        <path d={`M0 ${PLOT.height}H${PLOT.width}V0`} className={styles.frame} />
        <polyline
          className={styles.path}
          points={SWINGS.filter((swing) => head >= swing.at).map(({ x, y }) => `${x},${y}`).join(' ')}
        />
        {CANDLES.map((candle, i) => head > i && (
          <g key={candle.x} className={candle.isUp ? styles.up : styles.down}>
            <line x1={candle.x} x2={candle.x} y1={candle.high} y2={candle.low} />
            <rect x={candle.x - BODY_WIDTH / 2} y={candle.top} width={BODY_WIDTH} height={candle.height} />
          </g>
        ))}
        {SWINGS.map(({ x, y, side, label, at }) => (
          <g key={at} className={styles.swing} data-on={head >= at || undefined}>
            <circle cx={x} cy={y} r="2.5" />
            <text x={x} y={side === 'high' ? y - 8 : y + 8} dy={side === 'high' ? 0 : '0.75em'} textAnchor="middle">{label}</text>
          </g>
        ))}
        <g className={tone}>
          <line x1="0" x2={PLOT.width} y1={last.closeY} y2={last.closeY} className={styles.priceLine} />
          <rect x={PLOT.width} y={last.closeY - TAG_HEIGHT / 2} width={CHART.width - PLOT.width} height={TAG_HEIGHT} rx="2" />
          <text x={CHART.width - 4} y={last.closeY} dy="0.35em" textAnchor="end" className={styles.priceTag}>{formatPrice(last.prices.C)}</text>
        </g>
      </svg>
    </div>
  );
}
