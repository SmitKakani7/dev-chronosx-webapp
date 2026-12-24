'use client';

import React, { useRef, useEffect } from 'react';
import commonStyles from '../riskManagement.module.scss';

export default function RiskCoinVideo() {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    useEffect(() => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas) return;

        let animId;

        const playVideo = () => {
            video.play().catch(() => {});
        };

        video.addEventListener('canplay', playVideo);
        playVideo();

        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        const render = () => {
            if (video.readyState >= 2 && canvas.width > 0 && canvas.height > 0) {
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

                const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                const data = imgData.data;
                const len = data.length;

                for (let i = 0; i < len; i += 4) {
                    const r = data[i];
                    const g = data[i + 1];
                    const b = data[i + 2];

                    // Chroma-key out the dark/black background of the video
                    if (r < 32 && g < 32 && b < 32) {
                        data[i + 3] = 0;
                    } else if (r < 65 && g < 65 && b < 65) {
                        const maxVal = Math.max(r, g, b);
                        data[i + 3] = Math.round(((maxVal - 32) / 33) * 255);
                    }
                }

                ctx.putImageData(imgData, 0, 0);
            }
            animId = requestAnimationFrame(render);
        };

        animId = requestAnimationFrame(render);

        return () => {
            video.removeEventListener('canplay', playVideo);
            if (animId) cancelAnimationFrame(animId);
        };
    }, []);

    return (
        <div className={commonStyles.showcaseVideoCorner}>
            <video
                ref={videoRef}
                src="/video/risk.mp4"
                autoPlay
                loop
                muted
                playsInline
                crossOrigin="anonymous"
                style={{ display: 'none' }}
            />
            <canvas
                ref={canvasRef}
                width={640}
                height={640}
                className={commonStyles.riskVideoSmall}
                style={{ maxWidth: '100%', maxHeight: '100%' }}
            />
        </div>
    );
}
