'use client';

import { removeStoredValue } from '@/lib/lunarWolfStorage';
import CommonSectionHeader from '@/components/CommonSectionHeader';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from './tradeSnap.module.scss';
import HistoryButton from '@/components/historyButton';
import { analyzeTradeScreenshots, dataUrlToBlob, extractTradesFromPayload, notifyBrowserTradeSnapReady } from '@/lib/tradeSnapApi';
import { getStoredUserId } from '@/lib/authSession';
import { toast } from '@/components/toast';
import { notifyCreditsUpdated } from '@/lib/credits';
import { useLanguage } from '@/context/LanguageContext';
import { localizeServerText } from '@/lib/i18n';
import { MonitorIcon } from '@/icons/tradeSnapIcons';
import TradeSnapMobileNotice from './components/TradeSnapMobileNotice';
import TradeSnapScannerPanel from './components/TradeSnapScannerPanel';
import TradeSnapSnapshotPanel from './components/TradeSnapSnapshotPanel';
import TradeSnapResultsPanel from './components/TradeSnapResultsPanel';
import TradeSnapModals from './components/TradeSnapModals';
import TradeSnapGuidePanel from './components/TradeSnapGuidePanel';
import useTradeSnapHistory from './hooks/useTradeSnapHistory';
import { useTradeSnapStore } from '@/context/toolState';
import { useCommunityGateContext, INTELLIGENCE_CHANNEL_SLUG } from '@/context/CommunityGateContext';

function getUserId() {
    return getStoredUserId();
}

export default function TradeSnap() {
    const { t } = useLanguage();
    const { requireCommunityAccess } = useCommunityGateContext();
    const [error, setError] = useState(null);
    const autoCaptureOptions = [
        { value: '', label: t('tradeSnap.index.autoOff', 'Off') },
        { value: '1', label: t('tradeSnap.index.every1Min', 'Every 1 min') },
        { value: '5', label: t('tradeSnap.index.every5Min', 'Every 5 min') },
        { value: '30', label: t('tradeSnap.index.every30Min', 'Every 30 min') },
        { value: '60', label: t('tradeSnap.index.every1Hour', 'Every 1 hour') },
        { value: '90', label: t('tradeSnap.index.every15Hour', 'Every 1.5 hour') },
        { value: '120', label: t('tradeSnap.index.every2Hour', 'Every 2 hour') },
    ];

    const {
        isSharing,
        setIsSharing,
        stream,
        setStream,
        capturedImage,
        setCapturedImage,
        discardSnapshot,
        showSnapshot,
        setShowSnapshot,
        isAnalyzing,
        setIsAnalyzing,
        showAnalysis,
        setShowAnalysis,
        allAnalyses,
        setAllAnalyses,
        autoCaptureInterval,
        setAutoCaptureInterval,
        nextScreenshotEndTime,
        setNextScreenshotEndTime,
        shouldAutoAnalyze,
        setShouldAutoAnalyze,
        selectedAnalysis,
        setSelectedAnalysis,
        isDetailModalOpen,
        setIsDetailModalOpen,
        resetToInitial
    } = useTradeSnapStore();

    const [isDesktop, setIsDesktop] = useState(true);
    const [isScreenShareSupported, setIsScreenShareSupported] = useState(true);

    const videoRef = useRef(null);
    const canvasRef = useRef(null);

    // History management hook
    const {
        historyOpen,
        setHistoryOpen,
        historyLoading,
        historyItems,
        confirmDeleteOpen,
        setConfirmDeleteOpen,
        openHistory,
        requestDeleteHistory,
        confirmDeleteHistory,
    } = useTradeSnapHistory({ setError });

    useEffect(() => {
        const check = () => {
            const userAgent = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
            const isSmallMobile = window.innerWidth < 768 && /iPhone|iPod|Android.*Mobile/i.test(userAgent);
            
            const hasDisplayMedia = typeof navigator !== 'undefined' &&
                !!navigator.mediaDevices &&
                typeof navigator.mediaDevices.getDisplayMedia === 'function';

            // Allow desktop and wide viewports (including 1440px screens) full access to AI Chart Scanner
            setIsDesktop(window.innerWidth >= 768 || !isSmallMobile);
            setIsScreenShareSupported(hasDisplayMedia);
        };
        check();
        window.addEventListener('resize', check);
        return () => window.removeEventListener('resize', check);
    }, []);

    useEffect(() => {
        if (error) {
            toast.dismiss();
            localizeServerText(error).then((m) => toast.error(m));
            setError(null);
        }
    }, [error]);

    const [analysisError, setAnalysisError] = useState(null);

    const stopScreenShare = useCallback(() => {
        if (stream) {
            stream.getTracks().forEach((t) => t.stop());
            setStream(null);
        }
        if (videoRef.current) videoRef.current.srcObject = null;
        setIsSharing(false);
        // Preserved: Captured screenshot & analyses stay intact across screen sharing sessions
        setAutoCaptureInterval(null);
        setNextScreenshotEndTime(null);
        setAnalysisError(null);
    }, [stream, setStream, setIsSharing, setAutoCaptureInterval, setNextScreenshotEndTime]);

    const handleResetToInitial = useCallback(() => {
        stopScreenShare();
        resetToInitial();
    }, [stopScreenShare, resetToInitial]);

    const startScreenShare = useCallback(async () => {
        try {
            setAutoCaptureInterval(null);
            setNextScreenshotEndTime(null);
            setAnalysisError(null);

            if (!isScreenShareSupported || !navigator.mediaDevices?.getDisplayMedia) {
                toast.dismiss();
                throw new Error(t('tradeSnap.index.screenShareUnsupported', 'Screen sharing is not supported on mobile devices or in Safari on iOS. Please use desktop Chrome, Edge, or Safari on Mac.'));
            }
            let mediaStream;
            try {
                mediaStream = await navigator.mediaDevices.getDisplayMedia({
                    video: {
                        width: { ideal: 1920, max: 1920 },
                        height: { ideal: 1080, max: 1080 },
                        frameRate: { ideal: 30, max: 60 },
                    },
                    audio: true,
                    selfBrowserSurface: 'include',
                });
            } catch (constraintErr) {
                if (constraintErr?.name === 'NotAllowedError') throw constraintErr;
                mediaStream = await navigator.mediaDevices.getDisplayMedia({
                    video: true,
                });
            }
            setStream(mediaStream);
            setIsSharing(true);
            mediaStream.getVideoTracks()[0].addEventListener('ended', stopScreenShare);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
                videoRef.current.play().catch(console.error);
            }
            setTimeout(() => window.focus(), 100);
        } catch (err) {
            if (err?.name === 'NotAllowedError') {
                setError(t('tradeSnap.index.permissionDenied', 'Screen sharing permission was denied.'));
            } else if (err?.name === 'NotFoundError') {
                setError(t('tradeSnap.index.noSourceSelected', 'No screen sharing source was selected.'));
            } else {
                setError(err?.message || t('tradeSnap.index.startFailed', 'Failed to start screen sharing'));
            }
        }
    }, [stopScreenShare, isScreenShareSupported, setAutoCaptureInterval, setNextScreenshotEndTime, setStream, setIsSharing, t]);

    useEffect(() => {
        if (videoRef.current && stream) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(console.error);
        }
    }, [stream]);

    const captureFromVideo = useCallback(async (videoEl) => {
        // 1. Try ImageCapture API for native pixel-perfect screen frame
        if (stream) {
            try {
                const track = stream.getVideoTracks?.()[0];
                if (track && track.readyState === 'live' && typeof window !== 'undefined' && 'ImageCapture' in window) {
                    const imageCapture = new window.ImageCapture(track);
                    const bitmap = await imageCapture.grabFrame();
                    if (bitmap && bitmap.width > 0 && bitmap.height > 0) {
                        const canvas = canvasRef.current || document.createElement('canvas');
                        canvas.width = bitmap.width;
                        canvas.height = bitmap.height;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            ctx.imageSmoothingEnabled = true;
                            ctx.imageSmoothingQuality = 'high';
                            ctx.drawImage(bitmap, 0, 0);
                            return canvas.toDataURL('image/png', 1.0);
                        }
                    }
                }
            } catch (icErr) {
                console.warn('Native ImageCapture fallback to video element:', icErr);
            }
        }

        // 2. High-fidelity canvas drawing from video element
        const canvas = canvasRef.current;
        if (!videoEl || !canvas) return null;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;

        const w = videoEl.videoWidth || videoEl.clientWidth || 1920;
        const h = videoEl.videoHeight || videoEl.clientHeight || 1080;
        if (w <= 0 || h <= 0) return null;

        canvas.width = w;
        canvas.height = h;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(videoEl, 0, 0, w, h);
        return canvas.toDataURL('image/png', 1.0);
    }, [stream]);

    const captureScreenshot = useCallback(async () => {
        const image = await captureFromVideo(videoRef.current);
        if (!image) {
            setError(t('tradeSnap.index.captureFailed', 'Unable to capture screenshot'));
            return;
        }
        setCapturedImage(image);
        setShowSnapshot(true);
        setAnalysisError(null);
    }, [captureFromVideo, setCapturedImage, setShowSnapshot]);

    const pushAnalysis = useCallback((analysisData) => {
        const trades = Array.isArray(analysisData)
            ? analysisData
            : extractTradesFromPayload({ ai_response: analysisData });
        if (!trades.length) return;

        setAllAnalyses([
            { data: trades, timestamp: new Date().toISOString() },
        ]);
        setShowAnalysis(true);
    }, [setAllAnalyses, setShowAnalysis]);

    const applyAnalyzeResult = useCallback((result, { onInvalidChart } = {}) => {
        const trades = extractTradesFromPayload(result);
        if (trades[0]?.error) {
            const errText = t('tradeSnap.pleaseAddGraphScreenshot', 'Please add a graph screenshot to analyze');
            setError(errText);
            setAnalysisError(errText);
            onInvalidChart?.();
            return false;
        }
        if (!trades.length) {
            const errText = t('tradeSnap.pleaseAddGraphScreenshot', 'Please add a graph screenshot to analyze');
            setError(errText);
            setAnalysisError(errText);
            onInvalidChart?.();
            return false;
        }
        pushAnalysis(trades);
        return true;
    }, [pushAnalysis, t]);

    const runAnalyzeImage = useCallback(async () => {
        if (!capturedImage) {
            setError(t('tradeSnap.pleaseAddGraphScreenshot', 'Please add a graph screenshot to analyze'));
            return;
        }
        setIsAnalyzing(true);
        setAnalysisError(null);
        setShowAnalysis(true);

        if (typeof window !== 'undefined') {
            try {
                if ('Notification' in window && Notification.permission === 'default') {
                    Notification.requestPermission().catch(() => {});
                }
                sessionStorage.setItem('lunarwolf_tradesnap_active_job', JSON.stringify({
                    startedAt: Date.now(),
                    isRunning: true
                }));
            } catch (_) {}
        }

        try {
            const blob = await dataUrlToBlob(capturedImage);
            const result = await analyzeTradeScreenshots([blob], getUserId());
            if (applyAnalyzeResult(result, { onInvalidChart: () => setShowSnapshot(true) })) {
                setShowSnapshot(false);
                setAnalysisError(null);
                notifyBrowserTradeSnapReady(
                    t('tradeSnap.scannerTitle', 'AI Live Chart Scanner'),
                    t('tradeSnap.analysisReadyNotification', 'AI Chart analysis complete! Trade setup generated.')
                );
                toast.success(t('tradeSnap.analysisSuccessToast', 'AI Chart analysis complete! Trade setup generated.'));
                toast.success(t('tradeSnap.index.creditsDeducted', '{{count}} credits have been deducted from your account.', { count: 15 }));
                if (typeof window !== 'undefined') {
                    try { removeStoredValue(sessionStorage, 'lunarwolf_tradesnap_active_job'); } catch (_) {}
                }
            }
        } catch (err) {
            if (typeof window !== 'undefined') {
                try { removeStoredValue(sessionStorage, 'lunarwolf_tradesnap_active_job'); } catch (_) {}
            }

            if (err?.message?.includes('timed out') || err?.name === 'AbortError') {
                const timeoutMsg = err?.message || t('tradeSnap.index.timedOut', 'Analysis timed out after 75s. The server is under high load. Please retry.');
                setAnalysisError(timeoutMsg);
                setError(timeoutMsg);
                return;
            }

            if (err?.detail?.error_code === 'INSUFFICIENT_CREDITS' || err?.message?.toLowerCase().includes('insufficient credits')) {
                const creditMsg = t('tradeSnap.insufficientCredits', 'Insufficient credits. Please upgrade your plan.');
                setAnalysisError(creditMsg);
                setError(creditMsg);
                notifyCreditsUpdated(0);
                return;
            }
            if (err?.status === 401 || err?.message?.toLowerCase().includes('session expired') || err?.message?.toLowerCase().includes('log in')) {
                const authMsg = err?.message || t('tradeSnap.index.sessionExpired', 'Session expired. Please log in again.');
                setAnalysisError(authMsg);
                setError(authMsg);
                return;
            }

            // User-friendly toast message for non-chart/invalid images or backend vision processing failures
            const friendlyMsg = err?.message || t('tradeSnap.pleaseAddGraphScreenshot', 'Please add a graph screenshot to analyze');
            setAnalysisError(friendlyMsg);
            setError(friendlyMsg);
        } finally {
            setIsAnalyzing(false);
        }
    }, [capturedImage, applyAnalyzeResult, setShowSnapshot, setIsAnalyzing, setShowAnalysis, t]);

    const runAnalyzeImageRef = useRef(runAnalyzeImage);
    useEffect(() => {
        runAnalyzeImageRef.current = runAnalyzeImage;
    }, [runAnalyzeImage]);

    const analyzeImage = useCallback(() => {
        if (!capturedImage) {
            setError(t('tradeSnap.pleaseAddGraphScreenshot', 'Please add a graph screenshot to analyze'));
            return;
        }
        return requireCommunityAccess(
            () => runAnalyzeImageRef.current(),
            { requiredSlug: INTELLIGENCE_CHANNEL_SLUG, featureName: 'AI Chart Scanner' }
        );
    }, [capturedImage, requireCommunityAccess, t]);

    const handleScreenshot = async () => {
        await captureScreenshot();
        if (autoCaptureInterval) {
            setNextScreenshotEndTime(Date.now() + autoCaptureInterval * 60 * 1000);
        }
    };

    // Auto-capture: single
    useEffect(() => {
        if (!autoCaptureInterval || !isSharing) return;
        let lastCapture = Date.now();
        const timer = setInterval(async () => {
            if (Date.now() - lastCapture >= autoCaptureInterval * 60 * 1000) {
                captureScreenshot();
                lastCapture = Date.now();
                setNextScreenshotEndTime(Date.now() + autoCaptureInterval * 60 * 1000);
                setShouldAutoAnalyze(true);
            }
        }, 1000);
        return () => clearInterval(timer);
    }, [autoCaptureInterval, isSharing, captureScreenshot, setNextScreenshotEndTime, setShouldAutoAnalyze]);

    useEffect(() => {
        if (autoCaptureInterval && isSharing) {
            setNextScreenshotEndTime(Date.now() + autoCaptureInterval * 60 * 1000);
        } else {
            setNextScreenshotEndTime(null);
        }
    }, [autoCaptureInterval, isSharing, setNextScreenshotEndTime]);

    useEffect(() => {
        if (shouldAutoAnalyze && capturedImage && !isAnalyzing) {
            analyzeImage();
            setShouldAutoAnalyze(false);
        }
    }, [shouldAutoAnalyze, capturedImage, isAnalyzing, analyzeImage, setShouldAutoAnalyze]);

    const renderVideoPlaceholder = (sharing, loadingText) => (
        <div className={styles.videoPlaceholder}>
            <MonitorIcon className={styles.placeholderIcon} />
            <h3>
                {sharing 
                    ? loadingText 
                    : (isScreenShareSupported ? t('tradeSnap.noScreenSharing', 'No screen sharing active') : t('tradeSnap.screenShareNotSupported', 'Screen sharing not supported'))}
            </h3>
            <p>
                {sharing 
                    ? t('tradeSnap.waitScreenLoading', 'Please wait while we load your screen') 
                    : (isScreenShareSupported 
                        ? t('tradeSnap.clickStartSharing', 'Click "Start Sharing" to begin') 
                        : t('tradeSnap.desktopRequiredDesc', 'Screen sharing is not supported on mobile Safari or iOS devices. Please open on desktop Chrome, Edge, or Mac Safari.'))}
            </p>
        </div>
    );

    const openDetailModal = (analysis) => {
        setSelectedAnalysis(analysis);
        setHistoryOpen(false);
        setIsDetailModalOpen(true);
    };

    if (!isDesktop) {
        return <TradeSnapMobileNotice t={t} />;
    }

    return (
        <div className={styles.tradeSnap}>
            <canvas ref={canvasRef} className={styles.hiddenCanvas} aria-hidden="true" />

            <CommonSectionHeader
                badge="VISION NEURAL OCR APERTURE"
                badgeIcon={
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00B7FF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="9" />
                        <line x1="12" y1="3" x2="12" y2="7" />
                        <line x1="12" y1="17" x2="12" y2="21" />
                        <line x1="3" y1="12" x2="7" y2="12" />
                        <line x1="17" y1="12" x2="21" y2="12" />
                        <circle cx="12" cy="12" r="3" fill="#00B7FF" />
                    </svg>
                }
                title={t('tradeSnap.scannerTitle', 'AI Live Chart Scanner')}
                subtitle={t('tradeSnap.scannerDesc', 'Share your live chart screen or capture snapshots to get real-time AI technical analysis, key levels, and trade setups.')}
                isCard={true}
                rightAction={
                    <HistoryButton
                        text={t('tradeSnap.history', 'History')}
                        onClick={openHistory}
                    />
                }
            />

            <div className={styles.workspace}>
                <div className={styles.mainColumn}>
                    <TradeSnapScannerPanel
                        isSharing={isSharing}
                        stream={stream}
                        videoRef={videoRef}
                        autoCaptureInterval={autoCaptureInterval}
                        setAutoCaptureInterval={setAutoCaptureInterval}
                        autoCaptureOptions={autoCaptureOptions}
                        nextScreenshotEndTime={nextScreenshotEndTime}
                        stopScreenShare={stopScreenShare}
                        handleScreenshot={handleScreenshot}
                        startScreenShare={startScreenShare}
                        renderVideoPlaceholder={renderVideoPlaceholder}
                        t={t}
                    />
                </div>

                {!isSharing && !capturedImage && allAnalyses.length === 0 && (
                    <TradeSnapGuidePanel onStartSharing={startScreenShare} t={t} />
                )}

                {capturedImage && (showSnapshot || isAnalyzing || allAnalyses.length === 0) && (
                    <TradeSnapSnapshotPanel
                        capturedImage={capturedImage}
                        isAnalyzing={isAnalyzing}
                        analyzeImage={analyzeImage}
                        error={analysisError}
                        retryAnalysis={analyzeImage}
                        onDiscard={discardSnapshot}
                    />
                )}

                {allAnalyses.length > 0 && !isAnalyzing && (!showSnapshot || !capturedImage) && (
                    <TradeSnapResultsPanel
                        isAnalyzing={isAnalyzing}
                        allAnalyses={allAnalyses}
                        error={analysisError}
                        retryAnalysis={analyzeImage}
                        onNewScan={handleResetToInitial}
                    />
                )}
            </div>

            <TradeSnapModals
                isDetailModalOpen={isDetailModalOpen}
                setIsDetailModalOpen={setIsDetailModalOpen}
                selectedAnalysis={selectedAnalysis}
                historyOpen={historyOpen}
                setHistoryOpen={setHistoryOpen}
                historyLoading={historyLoading}
                historyItems={historyItems}
                openDetailModal={openDetailModal}
                handleDeleteHistoryItem={requestDeleteHistory}
                confirmDeleteOpen={confirmDeleteOpen}
                setConfirmDeleteOpen={setConfirmDeleteOpen}
                confirmDeleteHistoryItem={confirmDeleteHistory}
                t={t}
            />
        </div>
    );
}
