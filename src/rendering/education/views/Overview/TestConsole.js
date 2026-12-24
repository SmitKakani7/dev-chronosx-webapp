"use client";
import React from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import EduIcon from '../../components/EduIcon';
import { CATEGORIES } from '../../data/categories';
import { MOCK_EXAM_SECONDS, PRACTICE_QUESTIONS } from '../../data/practiceQuestions';
import ui from '../../styles/ui.module.scss';
import styles from './testConsole.module.scss';

const MODES = [{ id: 'practice', label: 'Practice test' }, { id: 'mock', label: 'Mock exam' }];
const LETTERS = ['A', 'B', 'C'];
const getSubject = ({ categorySlug }) => CATEGORIES.find(({ slug }) => slug === categorySlug)?.name;
const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

const ONE_ANSWER = { icon: 'target', title: 'One answer each', text: 'Every question is worth 1 mark' };
const RULES = {
  practice: [
    { icon: 'clock', title: 'No time limit', text: 'Take as long as you need' },
    { icon: 'check', title: 'Marked as you go', text: 'See the right answer after each question' },
    ONE_ANSWER,
  ],
  mock: [
    { icon: 'clock', title: `${formatTime(MOCK_EXAM_SECONDS)} minutes`, text: 'The clock starts when you do' },
    { icon: 'check', title: 'Marked at the end', text: 'See your score once you finish' },
    ONE_ANSWER,
  ],
};

/** Shown until the reader starts, so no question or timer runs before then. */
function Intro({ test }) {
  const { mode, total, start } = test;
  return (
    <div className={styles.intro}>
      <h3 className={styles.prompt}>Ready to begin?</h3>
      <p className={styles.hint}>{total} questions across {CATEGORIES.length} subjects.</p>
      <ul>
        {RULES[mode].map(({ icon, title, text }) => (
          <li key={title}>
            <EduIcon name={icon} size={26} />
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" className={ui.btnPrimary} onClick={start}>
        {mode === 'mock' ? 'Start exam' : 'Start test'}
        <EduIcon name="arrow" size={18} className={ui.arrow} />
      </button>
    </div>
  );
}

function Result({ test }) {
  const { correct, missed, total, start } = test;
  return (
    <div className={styles.result} role="status">
      <p className={styles.score}>{correct.length}<span>/{total}</span></p>
      <h3>{missed.length ? 'Here is what to revisit' : 'Every answer was right'}</h3>
      {missed.length > 0 && (
        <ul>
          {missed.map((item) => (
            <li key={item.id}>
              <Link href={`/education/courses/${item.courseSlug}/lessons/${item.lessonSlug}`}>
                <span>{item.prompt}</span>
                <EduIcon name="arrow" size={18} className={ui.arrow} />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className={ui.btnPrimary} onClick={start}>Take it again</button>
    </div>
  );
}

function Question({ test }) {
  const { question, answers, mode, index, total, choose, next } = test;
  const choice = answers[question.id];
  const hasAnswered = choice !== undefined;
  const isMarked = mode === 'practice' && hasAnswered;

  const getState = (option) => {
    if (!isMarked) return option === choice ? 'chosen' : undefined;
    if (option === question.answer) return 'right';
    return option === choice ? 'wrong' : 'dim';
  };

  return (
    <>
      <p className={styles.meta}>
        <strong>Question {index + 1} of {total}</strong>
        <span>{getSubject(question)}</span>
        <span>1 mark</span>
      </p>
      <h3 className={styles.prompt}>{question.prompt}</h3>
      <p className={styles.hint}>Choose one answer.</p>
      <div className={styles.options}>
        {question.options.map((option, i) => (
          <button
            key={option}
            type="button"
            data-state={getState(i)}
            aria-pressed={choice === i}
            aria-disabled={isMarked || undefined}
            onClick={() => choose(i)}
          >
            <span>{LETTERS[i]}</span>
            {option}
          </button>
        ))}
      </div>
      <div className={styles.foot}>
        <p role="status">
          {isMarked && (
            <><strong>{choice === question.answer ? 'Correct. ' : 'Not quite. '}</strong>{question.explanation}</>
          )}
        </p>
        <button type="button" className={hasAnswered ? ui.btnPrimary : ui.btnGlass} disabled={!hasAnswered} onClick={next}>
          {index + 1 === total ? 'Finish test' : 'Next question'}
        </button>
      </div>
    </>
  );
}

export default function TestConsole({ test }) {
  const reduced = useReducedMotion();
  const { mode, index, total, answers, isStarted, isFinished, secondsLeft, pickMode } = test;
  const step = isFinished ? 'result' : `${mode}-${isStarted ? index : 'intro'}`;
  const isMarked = mode === 'practice' || isFinished;

  const getMark = ({ id, answer }) => {
    if (answers[id] === undefined) return isFinished ? 'wrong' : undefined;
    if (!isMarked) return 'done';
    return answers[id] === answer ? 'right' : 'wrong';
  };

  return (
    <div className={styles.console}>
      <div className={styles.title}>
        <p>Trading Skills Test</p>
        <span>{total} questions, {total} marks</span>
      </div>
      <div className={styles.top}>
        <div className={styles.modes} role="group" aria-label="Test type">
          {MODES.map(({ id, label }) => (
            <button key={id} type="button" aria-pressed={mode === id} onClick={() => pickMode(id)}>
              {mode === id && <motion.i layoutId="test-mode" transition={{ duration: reduced ? 0 : 0.4, ease: [0.2, 0.7, 0.1, 1] }} />}
              <span>{label}</span>
            </button>
          ))}
        </div>
        <p className={styles.clock} data-low={(mode === 'mock' && secondsLeft <= 30) || undefined}>
          {mode === 'mock'
            ? <><EduIcon name="clock" size={17} />{formatTime(secondsLeft)}</>
            : 'No time limit'}
        </p>
      </div>
      {isStarted && (
        <div className={styles.sheet} aria-hidden="true">
          {PRACTICE_QUESTIONS.map((item, i) => (
            <span key={item.id} data-mark={getMark(item)} data-now={(!isFinished && i === index) || undefined}>{i + 1}</span>
          ))}
        </div>
      )}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={step}
          className={styles.body}
          initial={reduced ? false : { opacity: 0, x: 44 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, x: -44 }}
          transition={{ duration: reduced ? 0 : 0.28, ease: [0.3, 0, 0.2, 1] }}
        >
          {!isStarted && <Intro test={test} />}
          {isStarted && (isFinished ? <Result test={test} /> : <Question test={test} />)}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
