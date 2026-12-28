"use client";
import { useEffect, useRef } from 'react';

const FOLLOW = 0.14; // How quickly the light catches up with the pointer, per frame.
const RADIUS = 300; // Size of the light while the pointer is over the element.

/**
 * A light that follows the pointer over an element, eased every frame.
 * Writes --spot-x, --spot-y (px), --spot-r (px) and --spot-px, --spot-py (-0.5…0.5) on the element.
 */
export function useSpotlight() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const target = { x: 0, y: 0, r: 0 };
    const now = { x: 0, y: 0, r: 0 };
    let size = { w: 1, h: 1 };
    let frame = 0;

    const write = () => {
      el.style.setProperty('--spot-x', `${now.x.toFixed(1)}px`);
      el.style.setProperty('--spot-y', `${now.y.toFixed(1)}px`);
      el.style.setProperty('--spot-r', `${now.r.toFixed(1)}px`);
      el.style.setProperty('--spot-px', (now.x / size.w - 0.5).toFixed(4));
      el.style.setProperty('--spot-py', (now.y / size.h - 0.5).toFixed(4));
    };

    const tick = () => {
      const ease = reduceMotion ? 1 : FOLLOW;
      now.x += (target.x - now.x) * ease;
      now.y += (target.y - now.y) * ease;
      now.r += (target.r - now.r) * ease;
      write();
      const settled = Math.abs(target.x - now.x) < 0.3 && Math.abs(target.y - now.y) < 0.3 && Math.abs(target.r - now.r) < 0.3;
      frame = settled ? 0 : requestAnimationFrame(tick);
    };
    const run = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const place = (event) => {
      const rect = el.getBoundingClientRect();
      size = { w: rect.width, h: rect.height };
      target.x = event.clientX - rect.left;
      target.y = event.clientY - rect.top;
    };

    const onEnter = (event) => {
      if (event.pointerType === 'touch') return;
      place(event);
      // Start the light where the pointer came in, so it grows from there instead of sliding in.
      if (now.r < 1) {
        now.x = target.x;
        now.y = target.y;
      }
      target.r = RADIUS;
      run();
    };
    const onMove = (event) => {
      if (event.pointerType === 'touch') return;
      place(event);
      target.r = RADIUS;
      run();
    };
    const onLeave = () => {
      target.r = 0;
      run();
    };

    el.addEventListener('pointerenter', onEnter);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointerenter', onEnter);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, []);

  return ref;
}
