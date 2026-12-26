"use client";
import { useCallback, useSyncExternalStore } from 'react';

const STORAGE_KEY = 'education_progress_v1';
const CHANGE_EVENT = 'education:progress';
const EMPTY = {};

let cachedRaw = null;
let cachedValue = EMPTY;
// Holds progress for the visit when the browser refuses to write storage.
let unsavedRaw = null;

function readRaw() {
  if (unsavedRaw !== null) return unsavedRaw;
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch (_) {
    return null;
  }
}

const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const toText = (value) => (typeof value === 'string' ? value : '');

/** Stored progress can be damaged or edited by hand, so keep only the values the pages can use. */
function cleanProgress(stored) {
  if (!isRecord(stored)) return EMPTY;
  return Object.fromEntries(
    Object.entries(stored)
      .filter(([, record]) => isRecord(record))
      .map(([slug, record]) => [slug, {
        ...record,
        completedLessons: Array.isArray(record.completedLessons) ? record.completedLessons : [],
        lastLesson: toText(record.lastLesson) || null,
        lastAccessedAt: toText(record.lastAccessedAt),
      }]),
  );
}

function getSnapshot() {
  const raw = readRaw();
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    try {
      cachedValue = raw ? cleanProgress(JSON.parse(raw)) : EMPTY;
    } catch (_) {
      cachedValue = EMPTY;
    }
  }
  return cachedValue;
}

const getServerSnapshot = () => null;

function subscribe(listener) {
  window.addEventListener('storage', listener);
  window.addEventListener(CHANGE_EVENT, listener);
  return () => {
    window.removeEventListener('storage', listener);
    window.removeEventListener(CHANGE_EVENT, listener);
  };
}

function updateCourse(slug, update) {
  const all = getSnapshot();
  const now = new Date().toISOString();
  const current = all[slug] || { enrolledAt: now, completedLessons: [], lastLesson: null };
  const raw = JSON.stringify({ ...all, [slug]: { ...current, ...update(current), lastAccessedAt: now } });
  try {
    localStorage.setItem(STORAGE_KEY, raw);
    unsavedRaw = null;
  } catch (_) {
    unsavedRaw = raw;
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** Combine a course with its stored progress. */
export function getCourseProgress(course, progress) {
  const record = progress?.[course.slug];
  const completed = course.lessonSlugs.filter((slug) => record?.completedLessons?.includes(slug));
  const total = course.lessonSlugs.length;
  const lastIsOpen = course.lessonSlugs.includes(record?.lastLesson) && !completed.includes(record.lastLesson);
  const nextLesson = lastIsOpen
    ? record.lastLesson
    : course.lessonSlugs.find((slug) => !completed.includes(slug)) || course.lessonSlugs[0];

  return {
    isEnrolled: Boolean(record),
    completed,
    total,
    percent: total ? Math.round((completed.length / total) * 100) : 0,
    isCompleted: total > 0 && completed.length === total,
    nextLesson,
    lastAccessedAt: record?.lastAccessedAt || '',
  };
}

/** Enrollment and lesson progress, stored on this device. `progress` is null until hydrated. */
export function useEducationProgress() {
  const progress = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const enroll = useCallback((slug) => updateCourse(slug, () => ({})), []);

  // Opening a lesson never enrolls anyone; it only moves an existing enrollment's resume point.
  const visitLesson = useCallback((slug, lesson) => {
    if (getSnapshot()[slug]) updateCourse(slug, () => ({ lastLesson: lesson }));
  }, []);

  const setLessonCompleted = useCallback((slug, lesson, isCompleted) => {
    updateCourse(slug, (current) => {
      const others = (current.completedLessons || []).filter((item) => item !== lesson);
      return { lastLesson: lesson, completedLessons: isCompleted ? [...others, lesson] : others };
    });
  }, []);

  return { progress, isReady: progress !== null, enroll, visitLesson, setLessonCompleted };
}
