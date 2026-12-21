// The site has artwork for four subjects. Categories come from the API with a name only,
// so the name decides which artwork a category gets.
const SUBJECTS = [
  { key: 'arbitrage', icon: 'spread', pattern: /arbitrage|hedg/i },
  { key: 'ai', icon: 'scan', pattern: /\bai\b|artificial|machine learning/i },
  { key: 'algo', icon: 'nodes', pattern: /algo|automat|\bbots?\b|\beas?\b|expert advisor|\bmt5\b|quant/i },
  { key: 'forex', icon: 'candles', pattern: /forex|\bfx\b|currenc/i },
];
const DEFAULT_SUBJECT = SUBJECTS[3];

const findSubject = (name) => SUBJECTS.find(({ pattern }) => pattern.test(name || ''));
const slugify = (name) => (name || '')
  .toLowerCase()
  .trim()
  .replace(/[^\p{L}\p{N}]+/gu, '-')
  .replace(/^-|-$/g, '');

export const getSubjectKey = (name) => (findSubject(name) || DEFAULT_SUBJECT).key;

/** Add the slug, icon and artwork key the Education pages need. */
export function toCategories(categories) {
  return (categories || []).map(({ id, name }) => ({
    id,
    name,
    slug: slugify(name) || id,
    icon: (findSubject(name) || DEFAULT_SUBJECT).icon,
    subject: getSubjectKey(name),
  }));
}

/** Find a category by its slug or id, or by subject for short links such as /categories/forex. */
export function findCategory(categories, slug) {
  let wanted = slug;
  try { wanted = decodeURIComponent(slug); } catch { /* keep the raw text */ }
  return categories.find((category) => category.slug === wanted || category.id === wanted)
    || categories.find(({ name }) => findSubject(name)?.key === wanted)
    || null;
}
