'use client';

import React, { useEffect, useState } from 'react';
import NextScreenshotTimer from '../NextScreenshotTimer';
import { getToolCreditCost } from '@/lib/toolCredits';
import {
    LiveIcon,
    MonitorOffIcon,
    StopIcon,
    CameraIcon,
    PlayIcon
} from '@/icons/tradeSnapIcons';
import styles from '../tradeSnap.module.scss';

export default function TradeSnapScannerPanel({
    isSharing,
    stream,
    videoRef,
    autoCaptureInterval,
    setAutoCaptureInterval,
    autoCaptureOptions,
    nextScreenshotEndTime,
    stopScreenShare,
    handleScreenshot,
    startScreenShare,
    renderVideoPlaceholder,
    t
}) {
    const [creditCost, setCreditCost] = useState(null);

    useEffect(() => {
        let active = true;
        getToolCreditCost('/chart-scanner').then((cost) => {
            if (active) setCreditCost(cost);
        });
        return () => { active = false; };
    }, []);

    return (
        <div className={styles.panel}>
            <div className={styles.panelHeader}>
                <h3>
                    {isSharing ? (
                        <>
                            <LiveIcon />
                            {t('tradeSnap.liveScreenShare', 'Live Screen Share')}
                        </>
                    ) : (
                        <>
                            <MonitorOffIcon />
                            {t('tradeSnap.screenPreview', 'Screen Preview')}
                        </>
                    )}
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginLeft: 'auto' }}>
                    {creditCost > 0 && (
                        <span style={{ fontSize: '12px', fontWeight: 600, color: '#18C98B', background: 'rgba(24, 201, 139, 0.1)', padding: '3px 10px', borderRadius: '999px', whiteSpace: 'nowrap' }}>
                            {t('tradeSnap.tradeSnapScannerPanel.creditsPerUsage', '{{count}} Credits / Usage', { count: creditCost })}
                        </span>
                    )}
                    {isSharing && (
                    <div className={styles.autoCapture}>
                        <label htmlFor="auto-capture-single">{t('tradeSnap.autoCapture', 'Auto Capture')}</label>
                        <select
                            id="auto-capture-single"
                            value={autoCaptureInterval ?? ''}
                            onChange={(e) => setAutoCaptureInterval(e.target.value ? Number(e.target.value) : null)}
                        >
                            {autoCaptureOptions.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>
                    )}
                </div>
            </div>
            <div className={styles.videoFrame}>
                {isSharing && stream ? (
                    <video
                        ref={videoRef}
                        autoPlay
                        muted
                        playsInline
                        className={styles.video}
                        onLoadedMetadata={() => videoRef.current?.play().catch(console.error)}
                    />
                ) : (
                    renderVideoPlaceholder(isSharing, t('tradeSnap.loadingScreenShare', 'Loading screen share...'))
                )}
            </div>
            <div className={styles.panelActions}>
                {isSharing ? (
                    <>
                        <button type="button" className={styles.btnDanger} onClick={stopScreenShare}>
                            <StopIcon />
                            {t('tradeSnap.tradeSnapScannerPanel.stopSharing', 'Stop Sharing')}
                        </button>
                        {autoCaptureInterval ? (
                            <NextScreenshotTimer
                                intervalMinutes={autoCaptureInterval}
                                isActive={isSharing}
                                endTime={nextScreenshotEndTime}
                            />
                        ) : (
                            <button type="button" className={styles.btnPrimary} onClick={handleScreenshot}>
                                <CameraIcon />
                                {t('tradeSnap.captureScreenshot', 'Capture Screenshot')}
                            </button>
                        )}
                    </>
                ) : (
                    <button type="button" className={styles.btnPrimaryWide} onClick={startScreenShare}>
                        <PlayIcon />
                        {t('tradeSnap.startSharing', 'Start Sharing')}
                    </button>
                )}
            </div>
        </div>
    );
}
