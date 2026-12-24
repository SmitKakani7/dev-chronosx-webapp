import React from 'react';

const RADIUS = 34;
const LENGTH = 2 * Math.PI * RADIUS;

/** Decorative ring; the caller prints the same number as text. */
export default function ProgressRing({ percent, size = 84 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 84 84" fill="none" strokeWidth="8" aria-hidden="true">
      <circle cx="42" cy="42" r={RADIUS} stroke="var(--edu-track)" />
      {percent > 0 && (
        <circle
          cx="42"
          cy="42"
          r={RADIUS}
          stroke="var(--brand-primary)"
          strokeLinecap="round"
          strokeDasharray={`${(percent / 100) * LENGTH} ${LENGTH}`}
          transform="rotate(-90 42 42)"
        />
      )}
    </svg>
  );
}
