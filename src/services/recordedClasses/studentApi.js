/** Student-side Recorded Classes endpoints. */
import { rcRequest, toQuery } from './client';

const CLASSES = '/recorded-classes';
const id = encodeURIComponent;
const lessonPath = (classId, lessonId, action) => `${CLASSES}/${id(classId)}/lessons/${id(lessonId)}/${action}`;

export const studentClassesApi = {
    list: (params) => rcRequest(`${CLASSES}${toQuery(params)}`, { auth: 'none' }),
    categories: () => rcRequest(`${CLASSES}/categories`, { auth: 'none' }),
    get: (slugOrId) => rcRequest(`${CLASSES}/${id(slugOrId)}`, { auth: 'optional' }),
    enroll: (classId) => rcRequest(`${CLASSES}/${id(classId)}/enroll`, { method: 'POST' }),
    mine: (params, options) => rcRequest(`/my-recorded-classes${toQuery(params)}`, options),
    /** Counts as one view: call once per lesson open. */
    play: (classId, lessonId) => rcRequest(lessonPath(classId, lessonId, 'play'), { auth: 'optional' }),
    track: (classId, lessonId, body, { keepalive = false } = {}) =>
        rcRequest(lessonPath(classId, lessonId, 'track'), { method: 'POST', body, keepalive }),
    setComplete: (classId, lessonId, isCompleted) =>
        rcRequest(lessonPath(classId, lessonId, 'complete'), { method: 'POST', body: { is_completed: isCompleted } }),
};
