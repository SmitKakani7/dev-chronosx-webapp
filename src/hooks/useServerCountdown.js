'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getServerOffsetMs, ZERO_COUNTDOWN_POLL_MS } from '@/lib/tournamentHelpers';

/**
 * Server-time-adjusted countdown hook.
 * Computes offset = server_time - browser_time synchronously when serverTime updates
 * so device clock drift never causes a stale first-render remainingMs.
 * At zero, polls onZeroRefetch every 3s until targetTime or enabled changes.
 */
export function useServerCountdown({
  serverTime,
  targetTime,
  enabled = true,
  onZeroRefetch,
  refetchIntervalMs = ZERO_COUNTDOWN_POLL_MS,
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const onZeroRef = useRef(onZeroRefetch);
  const zeroTriggeredForRef = useRef(null);

  const offsetMs = useMemo(
    () => (serverTime ? getServerOffsetMs(serverTime) : 0),
    [serverTime]
  );

  useEffect(() => {
    onZeroRef.current = onZeroRefetch;
  }, [onZeroRefetch]);

  useEffect(() => {
    if (!enabled || !targetTime) return undefined;
    setNowMs(Date.now());
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [enabled, targetTime]);

  const targetMs = targetTime ? Date.parse(targetTime) : NaN;
  const validTarget = enabled && Number.isFinite(targetMs);
  const remainingMs = validTarget ? Math.max(0, targetMs - (nowMs + offsetMs)) : null;
  const isZero = validTarget && remainingMs <= 0;

  useEffect(() => {
    if (!isZero || !targetTime || typeof onZeroRef.current !== 'function') {
      if (!isZero) zeroTriggeredForRef.current = null;
      return undefined;
    }

    if (zeroTriggeredForRef.current !== targetTime) {
      zeroTriggeredForRef.current = targetTime;
      onZeroRef.current();
    }

    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      onZeroRef.current?.();
    }, refetchIntervalMs);

    return () => window.clearInterval(timer);
  }, [isZero, targetTime, refetchIntervalMs]);

  return { remainingMs: remainingMs ?? 0, remainingMsOrNull: remainingMs, isZero, serverOffsetMs: offsetMs };
}
