import { clearAuthAndRedirect, request, tryRefreshToken } from '@/lib/apiClient';
import { subscriptionApi } from '@/lib/subscriptionApi';
import { buildQuery, isWebUrl } from '@/utils/recordedClasses';

const CLASSES = '/recorded-classes';
const id = encodeURIComponent;

const hasToken = () => typeof window !== 'undefined' && Boolean(localStorage.getItem('access_token'));

/**
 * A 403 here means "not bought" or "access removed", not a dead session, so the shared
 * client must not log the student out on it. An expired token is still refreshed once.
 */
async function call(path, { isPublic = false, body, ...options } = {}) {
  const send = (extra) => request(path, {
    ...options,
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    skipAuthRedirect: true,
    ...extra,
  });

  try {
    return await send();
  } catch (error) {
    if (error.status !== 401 || !hasToken()) throw error;
    if (await tryRefreshToken()) return send();
    clearAuthAndRedirect();
    if (isPublic) return send({ skipAuth: true });
    throw error;
  }
}

const post = (path, body, options) => call(path, { ...options, method: 'POST', body });

const toData = (payload) => payload?.data ?? null;

const toList = (payload) => {
  const items = Array.isArray(payload?.data) ? payload.data : [];
  const { page = 1, total = items.length, pages = 1 } = payload?.meta || {};
  return { items, page, total, pages };
};

export const getClasses = async (filters) => toList(await call(`${CLASSES}${buildQuery(filters)}`, { isPublic: true }));

export const getClassCategories = async () => toList(await call(`${CLASSES}/categories`, { isPublic: true })).items;

export const getClass = async (slugOrId) => toData(await call(`${CLASSES}/${id(slugOrId)}`, { isPublic: true }));

export const getMyClasses = async (page = 1) => toList(await call(`/my-recorded-classes${buildQuery({ page, limit: 20 })}`));

/** `expectedPrice` protects the student: the server refuses if the price has changed. */
export const enrollInClass = async (classId, expectedPrice) => toData(await post(
  `${CLASSES}/${id(classId)}/enroll`,
  expectedPrice === undefined ? {} : { expected_price: expectedPrice },
));

export const getLessonPlayback = async (classId, lessonId) => toData(await call(
  `${CLASSES}/${id(classId)}/lessons/${id(lessonId)}/play`,
  { isPublic: true },
));

/** `keepalive` lets the last position reach the server while the page is closing. */
export const trackLesson = async (classId, lessonId, body, { keepalive = false } = {}) => toData(await post(
  `${CLASSES}/${id(classId)}/lessons/${id(lessonId)}/track`,
  body,
  { keepalive },
));

export const setLessonCompleted = async (classId, lessonId, isCompleted) => toData(await post(
  `${CLASSES}/${id(classId)}/lessons/${id(lessonId)}/complete`,
  { is_completed: isCompleted },
));

export const getWallet = async () => toData(await call('/wallet'));

export const getClassPurchases = async (page = 1) => toList(await call(
  `/wallet/transactions${buildQuery({ type: 'CLASS_PURCHASE', page, limit: 10 })}`,
));

/** Starts a normal wallet deposit and returns the checkout address. */
export async function createWalletDeposit(amount) {
  const url = subscriptionApi.extractCheckoutUrl(await post('/deposit/create', { purpose: 'wallet', amount }));
  if (!isWebUrl(url)) throw Object.assign(new Error('The payment page could not be opened. Please try again.'), { status: 400 });
  return url;
}
