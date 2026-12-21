export const LEVEL_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  all_levels: 'All levels',
};

export const COURSES_PER_PAGE = 12;
export const SEARCH_DELAY_MS = 400;

// Still of each subject's 3D object, shown until the live one loads.
export const getSubjectPoster = (subject) => `/assets/images/education/subjects/${subject}.webp`;
