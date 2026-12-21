'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';
import { RESOURCE_LINK_MS } from '../constants';

/**
 * Get a lesson's temporary video link once per lesson open, and renew it when it expires.
 * The link lives only in memory.
 */
export function useLessonPlayback({ classId, lessonId, videoRef, autoPlay = false }) {
    const [state, setState] = useState({ lesson: null, source: null, resources: [], error: null });
    const [hasVideoError, setHasVideoError] = useState(false);
    const canRenewRef = useRef(true);
    const loadedAtRef = useRef(0);
    const positionRef = useRef(0);
    const autoPlayRef = useRef(autoPlay);
    const requestRef = useRef(0);

    const load = useCallback(async (resume = null) => {
        const request = ++requestRef.current;
        setHasVideoError(false);
        if (!resume) setState({ lesson: null, source: null, resources: [], error: null });
        try {
            const { data } = await studentClassesApi.play(classId, lessonId);
            if (request !== requestRef.current) return;
            loadedAtRef.current = Date.now();
            setState({
                lesson: data,
                source: {
                    url: data.video_url,
                    startAt: resume ? resume.at : data.last_position_seconds,
                    autoPlay: resume ? resume.isPlaying : autoPlayRef.current,
                },
                resources: data.resources || [],
                error: null,
            });
        } catch (error) {
            if (request === requestRef.current) setState({ lesson: null, source: null, resources: [], error });
        }
    }, [classId, lessonId]);

    useEffect(() => {
        canRenewRef.current = true;
        positionRef.current = 0;
        load();
        return () => { requestRef.current += 1; };
    }, [load]);

    // Remember the position: a failed <video> may already report 0.
    useEffect(() => {
        const video = videoRef.current;
        if (!video || !state.source) return undefined;
        const remember = () => { if (video.currentTime > 0) positionRef.current = video.currentTime; };
        video.addEventListener('timeupdate', remember);
        return () => video.removeEventListener('timeupdate', remember);
    }, [state.source, videoRef]);

    const retry = useCallback(() => {
        canRenewRef.current = true;
        load(positionRef.current > 0 ? { at: positionRef.current, isPlaying: true } : null);
    }, [load]);

    /** The browser hides the HTTP status, so a failing temporary link is renewed once. */
    const handleVideoError = useCallback(() => {
        const isTemporaryLink = state.lesson?.expires_in_seconds !== null && state.lesson?.expires_in_seconds !== undefined;
        if (isTemporaryLink && canRenewRef.current) {
            canRenewRef.current = false;
            load({
                at: positionRef.current || state.source?.startAt || 0,
                isPlaying: positionRef.current > 0 || Boolean(state.source?.autoPlay),
            });
            return;
        }
        setHasVideoError(true);
    }, [load, state.lesson, state.source]);

    const handlePlaying = useCallback(() => {
        canRenewRef.current = true;
        setHasVideoError(false);
    }, []);

    const areResourcesFresh = useCallback(() => Date.now() - loadedAtRef.current < RESOURCE_LINK_MS, []);

    /** Download links last 30 minutes: get new ones and return the one that was clicked. */
    const renewResourceUrl = useCallback(async (index) => {
        const { data } = await studentClassesApi.play(classId, lessonId);
        loadedAtRef.current = Date.now();
        // Only the links change here, so the running video is not interrupted.
        setState((prev) => ({ ...prev, resources: data.resources || [] }));
        return data.resources?.[index]?.url;
    }, [classId, lessonId]);

    return {
        ...state,
        loading: !state.source && !state.error,
        hasVideoError,
        handleVideoError,
        handlePlaying,
        retry,
        areResourcesFresh,
        renewResourceUrl,
    };
}
