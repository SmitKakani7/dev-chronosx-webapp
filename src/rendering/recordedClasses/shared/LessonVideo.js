'use client';
import React, { useEffect, useRef } from 'react';
import styles from '../styles/player.module.scss';

const isHls = (url) => /\.m3u8($|\?)/i.test(url);

/**
 * Plain <video> that plays MP4/WebM links and HLS (.m3u8) streams.
 * A new `source` object loads its url and continues from `source.startAt`.
 *
 * @param {{ source: { url: string, startAt?: number, autoPlay?: boolean }, videoRef: object }} props
 */
export default function LessonVideo({ source, videoRef, title, poster, onError, onEnded, onPlaying }) {
    const onErrorRef = useRef(onError);
    onErrorRef.current = onError;

    useEffect(() => {
        const video = videoRef.current;
        if (!video || !source?.url) return undefined;
        let hls = null;
        let active = true;

        const onMetadata = () => {
            const startAt = Number(source.startAt) || 0;
            if (startAt > 0 && !(startAt >= video.duration)) video.currentTime = startAt;
            // Browsers may block autoplay; the student can still press play.
            if (source.autoPlay) video.play().catch(() => {});
        };
        const onVideoError = () => { if (active && video.error) onErrorRef.current?.(); };
        video.addEventListener('loadedmetadata', onMetadata, { once: true });
        video.addEventListener('error', onVideoError);

        const load = async () => {
            if (isHls(source.url)) {
                const { default: Hls } = await import('hls.js');
                if (!active) return;
                if (Hls.isSupported()) {
                    hls = new Hls();
                    hls.on(Hls.Events.ERROR, (_, details) => { if (active && details.fatal) onErrorRef.current?.(); });
                    hls.loadSource(source.url);
                    hls.attachMedia(video);
                    return;
                }
            }
            video.src = source.url;
        };
        load().catch(() => { if (active) onErrorRef.current?.(); });

        return () => {
            active = false;
            video.removeEventListener('loadedmetadata', onMetadata);
            video.removeEventListener('error', onVideoError);
            hls?.destroy();
            video.pause();
            video.removeAttribute('src');
            video.load();
        };
    }, [source, videoRef]);

    return (
        <video
            ref={videoRef}
            className={styles.video}
            controls
            playsInline
            controlsList="nodownload"
            preload="metadata"
            poster={poster || undefined}
            aria-label={title}
            onEnded={onEnded}
            onPlaying={onPlaying}
        />
    );
}
