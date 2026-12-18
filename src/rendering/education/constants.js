export const LEVEL_LABELS = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

// Suggested order on the overview page: each course relies on the one before it.
export const LEARNING_PATH = [
  { slug: 'reading-market-structure', reason: 'Know what price is doing' },
  { slug: 'position-sizing-and-drawdown', reason: 'Decide what you can lose' },
  { slug: 'backtesting-without-overfitting', reason: 'Test the idea fairly' },
  { slug: 'signal-filtering-and-validation', reason: 'Judge AI signals properly' },
];

// Rendered 3D object for each course, 1600x1000. The landing page keeps its own artwork.
export const getCourseImage = ({ slug }) => `/assets/images/education/courses/${slug}.webp`;

// Photo for each course card, 1200x750. A new course needs one here as well as its 3D object.
export const getCourseThumbnail = ({ slug }) => `/assets/images/education/courses/thumbnails/${slug}.webp`;

// Still of each subject's 3D object, shown until the live one loads.
export const getSubjectPoster = (slug) => `/assets/images/education/subjects/${slug}.webp`;
