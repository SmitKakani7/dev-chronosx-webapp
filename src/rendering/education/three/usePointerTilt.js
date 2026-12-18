import { useEffect, useRef } from 'react';

/** Pointer position across the window as -1..1 on each axis, kept in a ref so it never re-renders. */
export default function usePointerTilt(enabled) {
  const pointer = useRef({ x: 0, y: 0 });
  useEffect(() => {
    if (!enabled) return undefined;
    const handleMove = (event) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => window.removeEventListener('pointermove', handleMove);
  }, [enabled]);
  return pointer;
}
