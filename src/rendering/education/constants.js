export const LEVEL_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  all_levels: 'All levels',
};

export const COURSES_PER_PAGE = 12;
export const SEARCH_DELAY_MS = 400;

// Still of each subject's 3D object, shown until the live one loads.
<<<<<<< Updated upstream
export const getSubjectPoster = (subject) => `/assets/images/education/subjects/${subject}.webp`;
=======
export const getSubjectPoster = (slug) => `/assets/images/education/subjects/${slug}.webp`;

// Recorded classes use the API's level names, which add one for everybody.
export const CLASS_LEVEL_LABELS = { ...LEVEL_LABELS, all_levels: 'All levels' };

export const CLASS_LEVEL_OPTIONS = [['', 'Any level'], ...Object.entries(CLASS_LEVEL_LABELS)];

export const CLASS_PRICE_OPTIONS = [['', 'Any price'], ['true', 'Free'], ['false', 'Paid']];

export const CLASS_SORT_OPTIONS = [
  ['newest', 'Newest'],
  ['most_enrolled', 'Most enrolled'],
  ['price_low', 'Lowest price'],
  ['price_high', 'Highest price'],
];

// The admin panel's class form suggests the same names.
const CLASS_LANGUAGES = [
  'English', 'Hindi', 'Arabic', 'Spanish', 'Russian', 'Chinese',
  'Vietnamese', 'Indonesian', 'Filipino', 'Thai', 'Malay', 'Khmer',
];

export const CLASS_LANGUAGE_OPTIONS = [['', 'Any language'], ...CLASS_LANGUAGES.map((name) => [name, name])];
>>>>>>> Stashed changes
