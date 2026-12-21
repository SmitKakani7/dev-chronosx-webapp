'use client';
import { useCallback, useEffect, useRef } from 'react';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { HEARTBEAT_MS } from '../constants';

/**
 * Report real watch time to the server: every 15 s while playing, on pause, after a
 * seek, at the end, and when the student leaves. The server decides completion.
 */
export function useWatchTracker({ videoRef, classId, lessonId, durationSeconds, enabled, onProgress }) {
    const watchedRef = useRef(0);
    const inFlightRef = useRef(0);
    const lastTimeRef = useRef(0);
    const lastSentPositionRef = useRef(-1);
    const onProgressRef = useRef(onProgress);
    onProgressRef.current = onProgress;

    const reset = useCallback(() => { watchedRef.current = 0; }, []);

    useEffect(() => {
        const video = videoRef.current;
        if (!enabled || !video) return undefined;

        watchedRef.current = 0;
        inFlightRef.current = 0;
        lastSentPositionRef.current = -1;
        lastTimeRef.current = video.currentTime;
        let heartbeat = null;
        let seekTimer = null;
        let hasPlayed = false;
        let hasEnded = false;
        let seekOrigin = null;

        const send = async (event, { keepalive = false } = {}) => {
            const position = Math.min(Math.floor(lastTimeRef.current), Math.floor(durationSeconds));
            // Seconds already on their way to the server must not be counted twice.
            const delta = Math.max(0, Math.floor(watchedRef.current - inFlightRef.current));
            if (keepalive && delta === 0 && position === lastSentPositionRef.current) return;

            inFlightRef.current += delta;
            lastSentPositionRef.current = position;
            try {
                const { data } = await studentClassesApi.track(
                    classId,
                    lessonId,
                    { current_position_seconds: position, watched_delta_seconds: delta, event },
                    { keepalive }
                );
                watchedRef.current = Math.max(0, watchedRef.current - delta);
                onProgressRef.current?.(lessonId, data);
            } catch (error) {
                // The seconds stay in watchedRef and go out with the next report.
                console.warn('Watch progress was not saved:', error.message);
            } finally {
                inFlightRef.current -= delta;
            }
        };

        const stopHeartbeat = () => { clearInterval(heartbeat); heartbeat = null; };
        const flushSeek = () => {
            if (!seekTimer) return;
            clearTimeout(seekTimer);
            seekTimer = null;
        };

        const handlers = {
            // Browsers fire "timeupdate" just before "seeked", so remember where the jump began.
            seeking: () => { seekOrigin ??= lastTimeRef.current; },
            timeupdate: () => {
                if (seekOrigin !== null) return;
                const step = video.currentTime - lastTimeRef.current;
                if (step > 0 && step < 2) watchedRef.current += step;
                lastTimeRef.current = video.currentTime;
            },
            playing: () => {
                hasPlayed = true;
                hasEnded = false;
                if (!heartbeat) heartbeat = setInterval(() => send('heartbeat'), HEARTBEAT_MS);
            },
            pause: () => {
                stopHeartbeat();
                // Browsers also fire "pause" right before "ended" and while the bar is dragged.
                if (!video.ended && !video.seeking) send('pause');
            },
            seeked: () => {
                const isSameSpot = Math.abs(video.currentTime - (seekOrigin ?? lastTimeRef.current)) < 1;
                seekOrigin = null;
                lastTimeRef.current = video.currentTime;
                // Jumping to the saved position on open is not a seek by the student.
                if (isSameSpot || !hasPlayed) return;
                flushSeek();
                seekTimer = setTimeout(() => { seekTimer = null; send('seek'); }, 500);
            },
            ended: () => {
                hasEnded = true;
                stopHeartbeat();
                flushSeek();
                lastTimeRef.current = video.currentTime;
                send('ended');
            },
        };
        Object.entries(handlers).forEach(([name, handler]) => video.addEventListener(name, handler));
        if (!video.paused) handlers.playing();

        // After "ended" the server resets the resume point to 0; a late report would undo that.
        const leave = () => { if (hasPlayed && !hasEnded) send('pause', { keepalive: true }); };
        const onVisibility = () => {
            // Phones often close a hidden tab without any further event.
            if (document.visibilityState === 'hidden' && hasPlayed && !hasEnded) send('heartbeat', { keepalive: true });
        };
        window.addEventListener('pagehide', leave);
        document.addEventListener('visibilitychange', onVisibility);

        return () => {
            stopHeartbeat();
            flushSeek();
            Object.entries(handlers).forEach(([name, handler]) => video.removeEventListener(name, handler));
            window.removeEventListener('pagehide', leave);
            document.removeEventListener('visibilitychange', onVisibility);
            leave();
        };
    }, [videoRef, classId, lessonId, durationSeconds, enabled]);

    return { reset };
}
