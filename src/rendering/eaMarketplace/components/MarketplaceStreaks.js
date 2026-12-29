import React from 'react';
import styles from '../styles/eaMarketplace.module.scss';

const STREAK_LINES = [
    { x: 110, dur: '6.8s', delay: '-1.2s', op: 0.35 },
    { x: 260, dur: '8.2s', delay: '-3.5s', op: 0.25 },
    { x: 430, dur: '7.4s', delay: '-0.8s', op: 0.18 },
    { x: 980, dur: '7.9s', delay: '-2.7s', op: 0.18 },
    { x: 1160, dur: '6.5s', delay: '-4.4s', op: 0.28 },
    { x: 1320, dur: '8.8s', delay: '-1.9s', op: 0.36 },
];

/**
 * Subtle falling light glints behind the EA Marketplace header,
 * inspired by Education HeroStreaks while preserving Lunar Wolf tokens.
 */
export default function MarketplaceStreaks() {
    return (
        <svg className={styles.streaksSvg} viewBox="0 0 1440 460" fill="none" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
            <defs>
                <linearGradient id="eaStreakGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
                    <stop offset="50%" stopColor="currentColor" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
            </defs>
            {STREAK_LINES.map((line) => (
                <g
                    key={line.x}
                    className={styles.streakGroup}
                    style={{
                        '--streak-dur': line.dur,
                        '--streak-delay': line.delay,
                        '--streak-op': line.op,
                    }}
                >
                    <line x1={line.x} y1="-40" x2={line.x} y2="460" stroke="currentColor" strokeOpacity="0.06" strokeWidth="1" />
                    <rect
                        className={styles.streakGlint}
                        x={line.x - 1}
                        y="-120"
                        width="2"
                        height="120"
                        rx="1"
                        fill="url(#eaStreakGrad)"
                    />
                </g>
            ))}
        </svg>
    );
}
