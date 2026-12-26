// Pure helpers for recorded classes. Prices are USD; the wallet is USDT, charged 1:1.

export const CLASSES_PATH = '/education/classes';
export const MY_CLASSES_PATH = '/education/my-classes';

export const toNumber = (value) => {
  const number = typeof value === 'string' && !value.trim() ? NaN : Number(value ?? NaN);
  return Number.isFinite(number) ? number : null;
};

/** Rounds to cents, so 50 - 28.9 does not become 21.099999. */
export const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export function formatMoney(value) {
  const number = toNumber(value) ?? 0;
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(roundMoney(number));
}

export function getPricing(item) {
  const price = toNumber(item?.price) ?? 0;
  const discount = toNumber(item?.discount_price);
  const final = toNumber(item?.final_price) ?? discount ?? price;
  const isFree = Boolean(item?.is_free) || final <= 0;
  return {
    isFree,
    final: isFree ? 0 : final,
    // Crossed out only when it is really higher than what the student pays.
    original: !isFree && discount !== null && price > final ? price : null,
  };
}

export const getClassHref = (item) => `${CLASSES_PATH}/${encodeURIComponent(item?.slug || item?.id || '')}`;

export const getLessonHref = (item, lessonId) => `${getClassHref(item)}/lessons/${encodeURIComponent(lessonId)}`;

export const getLessons = (item) => (item?.sections || []).flatMap((section) => section?.lessons || []);

export const isLessonDone = (lesson) => Boolean(lesson?.progress?.is_completed);

/** Where "Continue learning" leads: the last lesson opened, then the first unfinished one. */
export function getResumeLessonId(item, progress = item?.progress) {
  const lessons = getLessons(item);
  const last = progress?.last_lesson_id ?? item?.last_lesson_id;
  if (last && (!lessons.length || lessons.some((lesson) => lesson.id === last))) return last;
  const open = lessons.filter((lesson) => !lesson.is_locked);
  return (open.find((lesson) => !isLessonDone(lesson)) || open[0] || lessons[0])?.id ?? null;
}

/** The main button of a class, from its enrollment status. */
export function getClassAction(item) {
  const { isFree, final } = getPricing(item);
  switch (item?.enrollment_status) {
    case 'active':
      return { type: 'continue', label: 'Continue learning' };
    case 'revoked':
      return { type: 'blocked', label: '' };
    case 'expired':
      return isFree
        ? { type: 'enroll', label: 'Enroll free' }
        : { type: 'buy', label: `Buy again for ${formatMoney(final)}` };
    default:
      return isFree
        ? { type: 'enroll', label: 'Enroll free' }
        : { type: 'buy', label: `Buy for ${formatMoney(final)}` };
  }
}

export function getClassProgress(item, progress = item?.progress) {
  const lessons = getLessons(item);
  const total = lessons.length || (toNumber(item?.lessons_count ?? item?.total_lessons) ?? 0);
  const completed = toNumber(progress?.completed_lessons_count) ?? lessons.filter(isLessonDone).length;
  const percent = toNumber(progress?.completion_percentage) ?? (total ? (completed / total) * 100 : 0);
  return { total, completed, percent: Math.min(100, Math.max(0, Math.round(percent))) };
}

/** Puts a `track` or `complete` reply into the loaded class. */
export function applyLessonProgress(item, lessonId, reply) {
  if (!item || !reply) return item;
  return {
    ...item,
    progress: reply.class ? { ...item.progress, ...reply.class } : item.progress,
    sections: (item.sections || []).map((section) => ({
      ...section,
      lessons: (section.lessons || []).map((lesson) => (
        lesson.id === lessonId && reply.lesson
          ? { ...lesson, progress: { ...lesson.progress, ...reply.lesson } }
          : lesson
      )),
    })),
  };
}

export function formatDuration(seconds) {
  const total = Math.max(0, Math.round(toNumber(seconds) ?? 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  return hours ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`;
}

export function formatDate(value) {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

/** Drops empty filters, so the address only carries what the student picked. */
export function buildQuery(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    const text = value === undefined || value === null ? '' : String(value).trim();
    if (text) query.set(key, text);
  });
  const text = query.toString();
  return text ? `?${text}` : '';
}

export const getErrorCode = (error) => error?.data?.error_code || error?.data?.detail?.error_code || '';

export const getErrorDetails = (error) => error?.data?.details || error?.data?.detail?.details || {};

const ERROR_TEXT = {
  CLASS_NOT_AVAILABLE: 'This class is not available.',
  NOT_FOUND: 'This class is not available.',
  UNAUTHORIZED: 'Please log in to continue.',
  FILE_UNAVAILABLE: 'The file could not be loaded. Please try again.',
  UPLOAD_URL_FAILED: 'The file could not be loaded. Please try again.',
  FILE_CHECK_FAILED: 'The file could not be loaded. Please try again.',
};

export function getErrorText(error) {
  const known = ERROR_TEXT[getErrorCode(error)];
  if (known) return known;
  // No status means the request never got an answer.
  if (!error?.status) return 'We could not reach the server. Check your connection and try again.';
  if (error.status === 401) return ERROR_TEXT.UNAUTHORIZED;
  if (error.status >= 500) return 'Something went wrong on our side. Please try again.';
  return error.message || 'Something went wrong. Please try again.';
}

/** What the low-balance box shows, from the server's numbers when it sent them. */
export function getShortfall(price, balance, details = {}) {
  const cost = toNumber(details.price) ?? toNumber(price) ?? 0;
  const available = toNumber(details.wallet_balance) ?? toNumber(balance) ?? 0;
  const missing = toNumber(details.missing_amount) ?? cost - available;
  return { price: cost, balance: available, missing: Math.max(0, roundMoney(missing)) };
}

/** Accepts plain amounts such as 19 or 19.50. Returns null for anything else. */
export function parseAmount(value) {
  const text = String(value ?? '').trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(text)) return null;
  return Number(text) > 0 ? Number(text) : null;
}

export const isWebUrl = (value) => /^https?:\/\//i.test(String(value || ''));

export const isHlsUrl = (value) => /\.m3u8(?:$|[?#])/i.test(String(value || ''));
