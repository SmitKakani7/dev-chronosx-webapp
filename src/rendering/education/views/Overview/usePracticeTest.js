"use client";
import { useCallback, useEffect, useMemo, useState } from 'react';
import { MOCK_EXAM_SECONDS, PRACTICE_QUESTIONS } from '../../data/practiceQuestions';

const START = { index: 0, answers: {}, isStarted: false, isFinished: false, secondsLeft: MOCK_EXAM_SECONDS };

/** Practice marks each answer at once. Mock is timed and marked at the end. */
export default function usePracticeTest() {
  const [mode, setMode] = useState('practice');
  const [state, setState] = useState(START);
  const question = PRACTICE_QUESTIONS[state.index];
  const isRunning = mode === 'mock' && state.isStarted && !state.isFinished;

  useEffect(() => {
    if (!isRunning) return undefined;
    const endsAt = Date.now() + MOCK_EXAM_SECONDS * 1000;
    const timer = setInterval(() => {
      const secondsLeft = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setState((current) => ({ ...current, secondsLeft, isFinished: current.isFinished || secondsLeft === 0 }));
    }, 250);
    return () => clearInterval(timer);
  }, [isRunning]);

  /** Picks a test type and goes back to its start screen. */
  const pickMode = useCallback((nextMode) => {
    setMode(nextMode);
    setState(START);
  }, []);

  const start = useCallback(() => setState({ ...START, isStarted: true }), []);

  const choose = useCallback((option) => {
    setState((current) => {
      const { id } = PRACTICE_QUESTIONS[current.index];
      if (mode === 'practice' && current.answers[id] !== undefined) return current;
      return { ...current, answers: { ...current.answers, [id]: option } };
    });
  }, [mode]);

  const next = useCallback(() => {
    setState((current) => (current.index + 1 < PRACTICE_QUESTIONS.length
      ? { ...current, index: current.index + 1 }
      : { ...current, isFinished: true }));
  }, []);

  // Only marked answers count, so a mock exam gives nothing away while it runs.
  const marked = useMemo(() => {
    if (mode === 'mock') return state.isFinished ? PRACTICE_QUESTIONS : [];
    return PRACTICE_QUESTIONS.filter((item) => state.answers[item.id] !== undefined);
  }, [mode, state.answers, state.isFinished]);
  const correct = marked.filter((item) => state.answers[item.id] === item.answer);
  const missed = marked.filter((item) => state.answers[item.id] !== item.answer);

  return { ...state, mode, question, total: PRACTICE_QUESTIONS.length, marked, correct, missed, pickMode, start, choose, next };
}
