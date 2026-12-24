"use client";
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Same condition as the `pinned` mixin in styles/_stage.scss.
export const PINNED_QUERY = '(min-width: 1025px) and (min-height: 640px)';

/**
 * Runs `build` with GSAP scoped to `root`, and again when the layout switches
 * between pinned and flowing. Never runs for visitors who prefer less motion,
 * so the CSS must describe the finished state.
 */
export default function useScrollTimeline(root, build) {
  const latest = useRef(build);
  useEffect(() => { latest.current = build; });

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia(root);
    media.add(
      { pinned: PINNED_QUERY, flowing: `not all and ${PINNED_QUERY}`, motion: '(prefers-reduced-motion: no-preference)' },
      ({ conditions }) => {
        if (!conditions.motion) return undefined;
        return latest.current({ gsap, ScrollTrigger, pinned: conditions.pinned, root: root.current });
      },
    );
    // Later triggers move when content above them changes height.
    let height = root.current.offsetTop;
    const observer = new ResizeObserver(() => {
      const next = root.current?.offsetTop;
      if (next === undefined || next === height) return;
      height = next;
      ScrollTrigger.refresh();
    });
    observer.observe(document.body);
    return () => {
      observer.disconnect();
      media.revert();
    };
  }, [root]);
}
