"use client";
import React, { useEffect, useRef, useState } from 'react';
import { lessonTitle } from '@/rendering/recordedClasses/utils/displayText';
import { useLessonTracking } from '@/hooks/useLessonTracking';
import { getLessonPlayback } from '@/services/recordedClassService';
import { getErrorText, isHlsUrl, toNumber } from '@/utils/recordedClasses';
import ui from '../../styles/ui.module.scss';
import styles from './classLesson.module.scss';

const RETRY_WINDOW_MS = 10000;

/** Plays one lesson. A dead or expired link is replaced without losing the student's place. */
export default function ClassPlayer({ classId, lesson, playback, isTracked, onProgress }) {
  const [video, setVideo] = useState(null);
  const [link, setLink] = useState(playback);
  const [error, setError] = useState('');
  const resume = useRef({ time: toNumber(playback.last_position_seconds) || 0, isPlaying: false });
  const refreshed = useRef({ at: 0, isRunning: false });
  const expiresAt = useRef(Infinity);

  const url = link.video_url;
  const isHls = isHlsUrl(url);

  useEffect(() => {
    const seconds = toNumber(link.expires_in_seconds);
    expiresAt.current = seconds === null ? Infinity : Date.now() + seconds * 1000;
  }, [link]);

  useLessonTracking({
    video, classId, lessonId: lesson.id, duration: toNumber(lesson.duration_seconds), isEnabled: isTracked, onProgress,
  });

  const refresh = async (isPlaying) => {
    if (refreshed.current.isRunning) return;
    refreshed.current = { at: Date.now(), isRunning: true };
    // Before the video has loaded, the saved place is still the one to go to.
    if (video?.readyState > 0) resume.current.time = video.currentTime;
    resume.current.isPlaying = isPlaying;
    setError('');
    try {
      setLink(await getLessonPlayback(classId, lesson.id));
    } catch (failure) {
      setError(getErrorText(failure));
    } finally {
      refreshed.current.isRunning = false;
    }
  };

  const handleFailure = () => {
    // A new link that fails straight away means the video itself is the problem.
    if (Date.now() - refreshed.current.at < RETRY_WINDOW_MS) setError('This video could not be played.');
    else refresh(Boolean(video && !video.paused));
  };
  const onFailure = useRef(handleFailure);
  useEffect(() => {
    onFailure.current = handleFailure;
  });

  useEffect(() => {
    if (!video || !url) return undefined;
    if (!isHls || video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = url;
      return undefined;
    }
    let hls = null;
    let isActive = true;
    import('hls.js').then(({ default: Hls }) => {
      if (!isActive) return;
      if (!Hls.isSupported()) {
        setError('This browser cannot play this video. Please try another browser.');
        return;
      }
      hls = new Hls();
      hls.on(Hls.Events.ERROR, (_, detail) => {
        if (detail.fatal) onFailure.current();
      });
      hls.loadSource(url);
      hls.attachMedia(video);
    }).catch(() => isActive && setError('This video could not be played.'));
    return () => {
      isActive = false;
      hls?.destroy();
    };
    // `link` too: a new answer may carry the same address and still has to be loaded.
  }, [video, url, isHls, link]);

  const handleLoaded = () => {
    const { time, isPlaying } = resume.current;
    // Close to the end there is nothing left to resume, so start again.
    if (time > 0 && time < video.duration - 3) video.currentTime = time;
    if (isPlaying) video.play().catch(() => {});
  };

  const handlePlay = () => {
    if (Date.now() < expiresAt.current) return;
    expiresAt.current = Infinity;
    refresh(true);
  };

  return (
    <div className={styles.player}>
      <video
        ref={setVideo}
        controls
        playsInline
        preload="metadata"
        controlsList="nodownload"
        aria-label={lessonTitle(lesson)}
        onLoadedMetadata={handleLoaded}
        onPlay={handlePlay}
        onError={handleFailure}
      />
      {error && (
        <div className={styles.playerError} role="alert">
          <p>{error}</p>
          <button type="button" className={ui.btnGlass} onClick={() => refresh(false)}>Try again</button>
        </div>
      )}
    </div>
  );
}
