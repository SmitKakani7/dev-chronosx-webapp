"use client";
import React from 'react';
import { motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import styles from './examPrep.module.scss';

const SIZE = 340;
const CENTER = SIZE / 2;
const RADIUS = 104;
const RINGS = [0.25, 0.5, 0.75, 1];
// An unanswered or missed subject still keeps a visible corner.
const FLOOR = 0.07;

const place = (i, count, reach) => {
  const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
  return [CENTER + Math.cos(angle) * RADIUS * reach, CENTER + Math.sin(angle) * RADIUS * reach];
};
const toPath = (points) => `M${points.map((point) => point.map((value) => value.toFixed(1)).join(' ')).join('L')}Z`;
const toShare = (share) => (share === null ? 'Not tested' : `${Math.round(share * 100)}%`);

/** Share of marked answers that were right, per subject. */
export default function SkillRadar({ scores }) {
  const reduced = useReducedMotion();
  const count = scores.length;
  const ring = (reach) => toPath(scores.map((_, i) => place(i, count, reach)));
  const shape = scores.map(({ share }, i) => place(i, count, Math.max(FLOOR, share ?? 0)));
  const transition = { duration: reduced ? 0 : 0.9, ease: [0.2, 0.8, 0.1, 1] };
  const summary = scores.map(({ name, share }) => `${name}: ${toShare(share)}`).join(', ');

  return (
    <svg className={styles.radar} viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={`Score by subject. ${summary}`}>
      {RINGS.map((reach) => <path key={reach} d={ring(reach)} className={styles.ringLine} />)}
      {scores.map(({ slug }, i) => {
        const [x, y] = place(i, count, 1);
        return <line key={slug} x1={CENTER} y1={CENTER} x2={x} y2={y} className={styles.ringLine} />;
      })}
      <motion.path fill="var(--brand-primary)" fillOpacity="0.28" stroke="var(--edu-action)" strokeWidth="2" strokeLinejoin="round" initial={false} animate={{ d: toPath(shape) }} transition={transition} />
      {shape.map(([cx, cy], i) => (
        <motion.circle key={scores[i].slug} r="5" fill="var(--edu-action)" stroke="var(--edu-solid)" strokeWidth="2" initial={false} animate={{ cx, cy }} transition={transition} />
      ))}
      {scores.map(({ slug, name, share }, i) => {
        const [x, y] = place(i, count, 1.14);
        const isSide = Math.abs(x - CENTER) > 2;
        const anchor = x > CENTER ? 'start' : 'end';
        return (
          <text key={slug} x={x} y={isSide ? y - 4 : y + (y > CENTER ? 12 : -20)} textAnchor={isSide ? anchor : 'middle'}>
            {name.split(' ')[0]}
            <tspan x={x} dy="18">{toShare(share)}</tspan>
          </text>
        );
      })}
    </svg>
  );
}
