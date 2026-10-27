'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { toast } from '@/components/toast';

export function useSpeechToText({ onResult, onStart, onEnd, onError, lang = 'en-US' } = {}) {
    const [isListening, setIsListening] = useState(false);
    const [isSupported, setIsSupported] = useState(false);
    const recognitionRef = useRef(null);
    const isListeningRef = useRef(false);
    const isManualStopRef = useRef(false);
    const sessionTranscriptRef = useRef('');
    const currentFinalRef = useRef('');
    const restartTimeoutRef = useRef(null);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (SpeechRecognition) {
                setIsSupported(true);
            }
        }
    }, []);

    const callbacksRef = useRef({ onResult, onStart, onEnd, onError });
    useEffect(() => {
        callbacksRef.current = { onResult, onStart, onEnd, onError };
    }, [onResult, onStart, onEnd, onError]);

    const cleanupRecognitionInstance = useCallback(() => {
        if (recognitionRef.current) {
            try {
                recognitionRef.current.onstart = null;
                recognitionRef.current.onresult = null;
                recognitionRef.current.onerror = null;
                recognitionRef.current.onend = null;
                recognitionRef.current.abort();
            } catch (_) {}
            recognitionRef.current = null;
        }
    }, []);

    const stopListening = useCallback(() => {
        isManualStopRef.current = true;
        isListeningRef.current = false;
        if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
            restartTimeoutRef.current = null;
        }
        cleanupRecognitionInstance();
        setIsListening(false);
        if (callbacksRef.current.onEnd) {
            callbacksRef.current.onEnd();
        }
    }, [cleanupRecognitionInstance]);

    const createAndStartRecognition = useCallback(async () => {
        if (typeof window === 'undefined') return;

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            toast.error('Voice input is not supported in this browser. Please use Chrome, Edge, or Safari.');
            isListeningRef.current = false;
            setIsListening(false);
            return;
        }

        // Clean up any stale recognition instance first
        cleanupRecognitionInstance();

        // Prompt for microphone permissions if not yet requested/granted
        if (navigator?.mediaDevices?.getUserMedia) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
                // Immediately release stream tracks so SpeechRecognition has full microphone access
                stream.getTracks().forEach((track) => track.stop());
            } catch (permErr) {
                if (permErr?.name === 'NotAllowedError' || permErr?.name === 'PermissionDeniedError') {
                    console.warn('Microphone permission denied:', permErr);
                    toast.error('Microphone access denied. Please allow microphone permissions in your browser settings.');
                    isManualStopRef.current = true;
                    isListeningRef.current = false;
                    setIsListening(false);
                    return;
                }
                console.warn('Microphone check notice:', permErr);
            }
        }

        if (isManualStopRef.current) return;

        try {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.lang = lang;
            recognition.maxAlternatives = 1;

            recognition.onstart = () => {
                isListeningRef.current = true;
                setIsListening(true);
                if (callbacksRef.current.onStart) {
                    callbacksRef.current.onStart();
                }
            };

            recognition.onresult = (event) => {
                let accumulatedFinal = '';
                let currentInterim = '';

                for (let i = 0; i < event.results.length; i++) {
                    const result = event.results[i];
                    if (result && result[0]) {
                        if (result.isFinal) {
                            accumulatedFinal += (accumulatedFinal ? ' ' : '') + result[0].transcript.trim();
                        } else {
                            currentInterim += (currentInterim ? ' ' : '') + result[0].transcript.trim();
                        }
                    }
                }

                currentFinalRef.current = accumulatedFinal;

                // Combine accumulated session text + current final + current interim
                const fullSessionText = [
                    sessionTranscriptRef.current,
                    accumulatedFinal,
                    currentInterim
                ]
                    .filter(Boolean)
                    .join(' ')
                    .replace(/\s+/g, ' ')
                    .trim();

                if (callbacksRef.current.onResult) {
                    callbacksRef.current.onResult(fullSessionText, {
                        final: [sessionTranscriptRef.current, accumulatedFinal].filter(Boolean).join(' ').trim(),
                        interim: currentInterim.trim(),
                        raw: fullSessionText
                    });
                }
            };

            recognition.onerror = (event) => {
                console.warn('Speech recognition event:', event.error);
                if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
                    toast.error('Microphone access denied. Please allow microphone permissions in your browser.');
                    isManualStopRef.current = true;
                    isListeningRef.current = false;
                    setIsListening(false);
                } else if (event.error === 'audio-capture') {
                    toast.error('No microphone found. Please connect a microphone and try again.');
                    isManualStopRef.current = true;
                    isListeningRef.current = false;
                    setIsListening(false);
                } else if (event.error === 'no-speech') {
                    // Silence timeout - do not force-stop; onend will seamlessly restart if user hasn't clicked stop
                } else if (event.error === 'network') {
                    // Temporary network glitch from speech service; onend will attempt auto-restart
                }

                if (callbacksRef.current.onError) {
                    callbacksRef.current.onError(event);
                }
            };

            recognition.onend = () => {
                // Persist any finalized text from this segment into sessionTranscriptRef
                if (currentFinalRef.current) {
                    sessionTranscriptRef.current = [sessionTranscriptRef.current, currentFinalRef.current]
                        .filter(Boolean)
                        .join(' ')
                        .replace(/\s+/g, ' ')
                        .trim();
                    currentFinalRef.current = '';
                }

                // If user didn't manually stop listening, keep listening active by restarting
                if (!isManualStopRef.current && isListeningRef.current) {
                    restartTimeoutRef.current = setTimeout(() => {
                        if (!isManualStopRef.current && isListeningRef.current) {
                            try {
                                recognition.start();
                            } catch (_) {
                                // If restarted instance throws, spin up a fresh recognition instance
                                createAndStartRecognition();
                            }
                        }
                    }, 120);
                    return;
                }

                setIsListening(false);
                isListeningRef.current = false;
                if (callbacksRef.current.onEnd) {
                    callbacksRef.current.onEnd();
                }
            };

            recognitionRef.current = recognition;
            recognition.start();
        } catch (err) {
            console.error('Failed to start speech recognition:', err);
            // If already started, ignore; otherwise notify user
            if (err?.name !== 'InvalidStateError') {
                toast.error('Unable to start voice input. Please try again.');
            }
            setIsListening(false);
            isListeningRef.current = false;
        }
    }, [lang, cleanupRecognitionInstance]);

    const startListening = useCallback(() => {
        isManualStopRef.current = false;
        isListeningRef.current = true;
        sessionTranscriptRef.current = '';
        currentFinalRef.current = '';
        if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
            restartTimeoutRef.current = null;
        }
        createAndStartRecognition();
    }, [createAndStartRecognition]);

    const toggleListening = useCallback(() => {
        if (isListeningRef.current || isListening) {
            stopListening();
        } else {
            startListening();
        }
    }, [isListening, startListening, stopListening]);

    useEffect(() => {
        return () => {
            isManualStopRef.current = true;
            isListeningRef.current = false;
            if (restartTimeoutRef.current) {
                clearTimeout(restartTimeoutRef.current);
            }
            cleanupRecognitionInstance();
        };
    }, [cleanupRecognitionInstance]);

    return {
        isListening,
        isSupported,
        startListening,
        stopListening,
        toggleListening
    };
}
