export const PAGE_SIZE = 12;
export const ADMIN_PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 400;

export const LEVELS = ['beginner', 'intermediate', 'advanced', 'all_levels'];
export const STATUSES = ['draft', 'published', 'archived'];
export const SORTS = ['newest', 'most_enrolled', 'price_low', 'price_high'];

/** Allowed status changes, in the order the buttons are shown. */
export const STATUS_ACTIONS = {
    draft: ['published'],
    published: ['archived'],
    archived: ['published', 'draft'],
};

export const HEARTBEAT_MS = 15000;
export const NEXT_LESSON_COUNTDOWN_SECONDS = 5;
/** Resource links last 30 minutes; renew slightly earlier. */
export const RESOURCE_LINK_MS = 29 * 60 * 1000;

export const PAYMENT_POLL_MS = 3000;
export const PAYMENT_POLL_LIMIT_MS = 2 * 60 * 1000;

export const MAX_TAGS = 10;
export const MAX_RESOURCES = 5;
export const MAX_ACCESS_DAYS = 36500;
export const RESERVED_SLUGS = ['categories', 'payment'];

export const ENROLLED_PARAM = 'enrolled';

export const ROUTES = {
    catalog: '/recorded-classes',
    myClasses: '/my-recorded-classes',
    /** My classes with a just-bought class highlighted at the top. */
    myClassesWith: (slug) => `/my-recorded-classes?${ENROLLED_PARAM}=${encodeURIComponent(slug)}`,
    classPage: (slug) => `/recorded-classes/${encodeURIComponent(slug)}`,
    lesson: (slug, lessonId) => `/recorded-classes/${encodeURIComponent(slug)}/learn/${lessonId}`,
    admin: '/admin/recorded-classes',
    adminCategories: '/admin/recorded-classes/categories',
    adminNew: '/admin/recorded-classes/new',
    adminClass: (classId, tab) => `/admin/recorded-classes/${classId}/${tab}`,
};

/** The same screens inside the public Education section. */
export const EDUCATION_ROUTES = {
    catalog: '/education/courses',
    myClasses: '/education/my-learning',
    classPage: (slug) => `/education/courses/${encodeURIComponent(slug)}`,
    lesson: (slug, lessonId) => `/education/courses/${encodeURIComponent(slug)}/lessons/${lessonId}`,
};
