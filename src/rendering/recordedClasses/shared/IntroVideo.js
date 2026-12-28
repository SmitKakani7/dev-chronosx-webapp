'use client';
import React, { useEffect, useRef } from 'react';

const BLOCK_INTERACTION = { pointerEvents: 'none' };

/**
 * Class intro video: always plays on its own, muted and looping, with no play/pause controls.
 * Browsers only allow autoplay for muted video, so sound stays off.
 */
export default function IntroVideo({ src, poster, className, label }) {
    const videoRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return undefined;
        video.muted = true;
        const play = () => video.play?.().catch(() => {});
        // Resume if the browser paused it (tab hidden, power saving, etc.).
        play();
        video.addEventListener('pause', play);
        return () => video.removeEventListener('pause', play);
    }, [src]);

    return (
        <video
            ref={videoRef}
            className={className}
            src={src}
            poster={poster || undefined}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            disablePictureInPicture
            controlsList="nodownload nofullscreen noremoteplayback"
            style={BLOCK_INTERACTION}
            tabIndex={-1}
            aria-label={label}
            onContextMenu={(event) => event.preventDefault()}
        />
    );
}
