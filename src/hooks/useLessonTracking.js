"use client";
import { useEffect, useRef } from 'react';
import { trackLesson } from '@/services/recordedClassService';
import { createWatchCounter } from '@/utils/watchCounter';

const HEARTBEAT_MS = 20000;

/** Reports watched time every 20 seconds while playing, and on pause, seek and end. */
export function useLessonTracking({ video, classId, lessonId, duration, isEnabled, onProgress }) {
  const report = useRef(onProgress);
  useEffect(() => {
    report.current = onProgress;
  });

  useEffect(() => {
    if (!video || !isEnabled) return undefined;
    const counter = createWatchCounter();
    let isActive = true;
    let queue = Promise.resolve();

    const send = (event, options) => {
      const limit = duration || video.duration;
      const position = event === 'ended' ? limit || video.currentTime : video.currentTime;
      const body = {
        current_position_seconds: Math.floor(Math.min(position || 0, limit || Infinity)),
        watched_delta_seconds: counter.take(),
        event,
      };
      const post = async () => {
        try {
          const reply = await trackLesson(classId, lessonId, body, options);
          if (isActive && reply) report.current(lessonId, reply);
        } catch (error) {
          // Kept for the next report, unless the server refused it.
          if (!error.status || error.status >= 500) counter.giveBack(body.watched_delta_seconds);
        }
      };
      // One at a time, so an older reply never replaces a newer one. A closing page can't wait.
      if (options?.keepalive) post();
      else queue = queue.then(post);
    };

    const handleTime = () => counter.tick(video.currentTime, video.playbackRate);
    const handlePlay = () => counter.jump(video.currentTime);
    const handleSeeking = () => counter.jump(null);
    const handleSeeked = () => {
      counter.jump(video.currentTime);
      if (hasStarted) send('seek');
    };
    const handlePause = () => {
      if (!video.ended && !video.seeking) send('pause');
    };
    const handleEnded = () => send('ended');
    const handleLeave = () => {
      if (counter.hasUnsent()) send('pause', { keepalive: true });
    };
    // The jump to the resume point is not a seek by the student.
    let hasStarted = false;
    const handlePlaying = () => {
      hasStarted = true;
    };

    const listeners = {
      timeupdate: handleTime, play: handlePlay, playing: handlePlaying, seeking: handleSeeking,
      seeked: handleSeeked, pause: handlePause, ended: handleEnded,
    };
    Object.entries(listeners).forEach(([name, listener]) => video.addEventListener(name, listener));
    window.addEventListener('pagehide', handleLeave);
    const timer = setInterval(() => {
      if (!video.paused && !video.ended) send('heartbeat');
    }, HEARTBEAT_MS);

    return () => {
      handleLeave();
      isActive = false;
      clearInterval(timer);
      Object.entries(listeners).forEach(([name, listener]) => video.removeEventListener(name, listener));
      window.removeEventListener('pagehide', handleLeave);
    };
  }, [video, classId, lessonId, duration, isEnabled]);
}
