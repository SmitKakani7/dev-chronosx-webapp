// Fixed content of two overview sections: the subjects and the learning path.
// These are examples, not courses from the API, so they link to their subject's course list.
// `slug` also names the artwork in /assets/images/education/courses.
export const SHOWCASE_COURSES = [
  {
    slug: 'reading-market-structure',
    title: 'Reading Market Structure',
    description: 'Identify trend, range and transition from price alone, then plan trades around where an idea is proven wrong.',
    category: 'forex',
    level: 'beginner',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'position-sizing-and-drawdown',
    title: 'Position Sizing and Drawdown Control',
    description: 'Turn a stop distance into a position size, and set limits that keep a losing run survivable.',
    category: 'forex',
    level: 'beginner',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'expert-advisor-architecture',
    title: 'Expert Advisor Architecture for MT5',
    description: 'Structure an Expert Advisor so signals, risk and execution can be tested and changed separately.',
    category: 'algo',
    level: 'intermediate',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'backtesting-without-overfitting',
    title: 'Backtesting Without Overfitting',
    description: 'Run tests that can fail, and learn to tell a real edge from settings that simply fit the past.',
    category: 'algo',
    level: 'intermediate',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'spread-mechanics',
    title: 'Spread Mechanics',
    description: 'See how related prices drift apart, what it costs to trade the gap, and why it may not close.',
    category: 'arbitrage',
    level: 'intermediate',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'latency-and-hedging',
    title: 'Latency and Hedging',
    description: 'Measure the delay between seeing a price and filling an order, and manage the exposure in between.',
    category: 'arbitrage',
    level: 'advanced',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'ai-chart-reading',
    title: 'AI Chart Reading',
    description: 'Interpret AI chart analysis across timeframes, and check its claims against the price in front of you.',
    category: 'ai',
    level: 'beginner',
    lessons: 4,
    readMinutes: 4,
  },
  {
    slug: 'signal-filtering-and-validation',
    title: 'Signal Filtering and Validation',
    description: 'Judge whether a model’s signals add anything, filter the weak ones, and notice when performance fades.',
    category: 'ai',
    level: 'advanced',
    lessons: 4,
    readMinutes: 4,
  },
];

const step = (slug, reason) => ({ ...SHOWCASE_COURSES.find((course) => course.slug === slug), reason });

/** Each step relies on the one before it. */
export const LEARNING_PATH = [
  step('reading-market-structure', 'Know what price is doing'),
  step('position-sizing-and-drawdown', 'Decide what you can lose'),
  step('backtesting-without-overfitting', 'Test the idea fairly'),
  step('signal-filtering-and-validation', 'Judge AI signals properly'),
];

export const getShowcaseImage = ({ slug }) => `/assets/images/education/courses/${slug}.webp`;
export const getSubjectHref = (category) => `/education/categories/${category}`;
