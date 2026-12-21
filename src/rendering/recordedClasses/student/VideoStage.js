'use client';
import React from 'react';
import classNames from 'classnames';
import { useLanguage } from '@/context/LanguageContext';
import { goToLogin } from '@/services/recordedClasses/client';
import LessonVideo from '../shared/LessonVideo';
import { LoadingRegion, RcButton, Skeleton, StateMessage } from '../shared/ui';
import styles from '../styles/player.module.scss';

/**
 * The video frame with its loading and error states.
 * The <video> stays mounted while the link loads, so refs and listeners stay attached.
 */
export default function VideoStage({ videoRef, playback, title, onEnded, enrollAction, children }) {
    const { t } = useLanguage();
    const { error, hasVideoError } = playback;

    let overlay = null;
    if (playback.loading) {
        overlay = <LoadingRegion className={styles.stageLoading}><Skeleton height="100%" radius={0} /></LoadingRegion>;
    } else if (error) {
        const canRetry = error.status !== 401 && error.status !== 403 && error.status !== 404;
        overlay = (
            <StateMessage tone="danger" title={t('recordedClasses.player.cannotPlay', 'This lesson cannot be played')} text={error.message}>
                {error.status === 401 && <RcButton onClick={goToLogin}>{t('recordedClasses.login', 'Log in')}</RcButton>}
                {error.status === 403 && enrollAction}
                {canRetry && <RcButton variant="secondary" onClick={playback.retry}>{t('recordedClasses.retry', 'Try again')}</RcButton>}
            </StateMessage>
        );
    } else if (hasVideoError) {
        overlay = (
            <StateMessage
                tone="danger"
                title={t('recordedClasses.player.videoFailed', 'The video stopped loading')}
                text={t('recordedClasses.player.videoFailedText', 'Check your connection and try again. You will continue from the same point.')}
            >
                <RcButton variant="secondary" onClick={playback.retry}>{t('recordedClasses.retry', 'Try again')}</RcButton>
            </StateMessage>
        );
    }

    return (
        <div className={classNames(styles.stage, (error || hasVideoError) && styles.stageMessage)}>
            <LessonVideo
                videoRef={videoRef}
                source={playback.source}
                title={title}
                onError={playback.handleVideoError}
                onPlaying={playback.handlePlaying}
                onEnded={onEnded}
            />
            {overlay && <div className={styles.overlay}>{overlay}</div>}
            {!overlay && children}
        </div>
    );
}
