"use client";
import { useEffect, useRef } from 'react';

// Same condition as the `pinned` mixin in styles/_stage.scss.
export const PINNED_QUERY = '(min-width: 1025px) and (min-height: 640px)';

const MOTION_QUERY = '(prefers-reduced-motion: no-preference)';

let gsapPromise = null;

/** GSAP downloads after the page is interactive, once for every section. */
function loadGsap() {
  gsapPromise ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')])
    .then(([{ gsap }, { ScrollTrigger }]) => {
      gsap.registerPlugin(ScrollTrigger);
      return { gsap, ScrollTrigger };
    })
    .catch((error) => {
      gsapPromise = null;
      throw error;
    });
  return gsapPromise;
}

/** Sets up the animations and returns their cleanup. */
function startTimeline(root, latest, { gsap, ScrollTrigger }) {
  const media = gsap.matchMedia(root);
  media.add(
    { pinned: PINNED_QUERY, flowing: `not all and ${PINNED_QUERY}`, motion: MOTION_QUERY },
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
}

/**
 * Runs `build` with GSAP scoped to `root`, and again when the layout switches
 * between pinned and flowing. Never runs for visitors who prefer less motion,
 * so the CSS must describe the finished state.
 */
export default function useScrollTimeline(root, build) {
  const latest = useRef(build);
  useEffect(() => { latest.current = build; });

  useEffect(() => {
    let isActive = true;
    let stop = null;
    const motion = window.matchMedia(MOTION_QUERY);

    const start = () => {
      if (!motion.matches || stop) return;
      loadGsap()
        .then((library) => {
          if (isActive && !stop) stop = startTimeline(root, latest, library);
        })
        // Without GSAP the page simply shows its finished state.
        .catch((error) => console.warn('Could not load scroll animations:', error));
    };

    start();
    motion.addEventListener('change', start);
    return () => {
      isActive = false;
      motion.removeEventListener('change', start);
      stop?.();
    };
  }, [root]);
}
