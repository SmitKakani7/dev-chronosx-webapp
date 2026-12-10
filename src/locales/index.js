import en from './en.json';
import ar from './ar.json';
import ary from './ary.json';
import es from './es.json';
import ru from './ru.json';
import zh from './zh.json';
import vi from './vi.json';
import id from './id.json';
import fil from './fil.json';
import th from './th.json';
import ms from './ms.json';
import km from './km.json';

/**
 * In-memory cache for all supported language dictionaries.
 * Bundled statically for instantaneous 0ms reactivity without async loading delays.
 */
export const translations = {
  en,
  ar,
  ary,
  es,
  ru,
  zh,
  vi,
  id,
  fil,
  th,
  ms,
  km,
};

/** All supported locale codes */
export const SUPPORTED_LOCALES = ['en', 'ar', 'ary', 'es', 'ru', 'zh', 'vi', 'id', 'fil', 'th', 'ms', 'km'];

/** RTL locale codes */
export const RTL_LOCALES = ['ar', 'ary'];

/** Language URL aliases mapping (e.g. /arabic -> 'ar', /spanish -> 'es') */
export const LANGUAGE_ALIASES = {
  en: 'en',
  english: 'en',
  ar: 'ar',
  arabic: 'ar',
  ary: 'ary',
  darija: 'ary',
  moroccan: 'ary',
  'moroccan-arabic': 'ary',
  es: 'es',
  spanish: 'es',
  espanol: 'es',
  ru: 'ru',
  russian: 'ru',
  zh: 'zh',
  chinese: 'zh',
  mandarin: 'zh',
  vi: 'vi',
  vietnamese: 'vi',
  id: 'id',
  indonesian: 'id',
  fil: 'fil',
  filipino: 'fil',
  tagalog: 'fil',
  ph: 'fil',
  th: 'th',
  thai: 'th',
  ms: 'ms',
  malay: 'ms',
  melayu: 'ms',
  km: 'km',
  khmer: 'km',
  cambodian: 'km',
};

/**
 * Normalizes any language code, slug, alias or URL param into a valid canonical locale code.
 * @param {string} str
 * @returns {string|null}
 */
export function normalizeLocale(str) {
  if (!str || typeof str !== 'string') return null;
  const clean = str.trim().toLowerCase().replace(/^[/?#]+/, '').split(/[/&#?]/)[0];
  return LANGUAGE_ALIASES[clean] || (SUPPORTED_LOCALES.includes(clean) ? clean : null);
}

/**
 * Dynamically load dictionary for a given locale if not yet cached.
 *
 * @param {string} lang - Locale code
 * @returns {Promise<Object>}
 */
const localeLoaders = {
  en: () => import('./en.json'),
  ar: () => import('./ar.json'),
  ary: () => import('./ary.json'),
  es: () => import('./es.json'),
  ru: () => import('./ru.json'),
  zh: () => import('./zh.json'),
  vi: () => import('./vi.json'),
  id: () => import('./id.json'),
  fil: () => import('./fil.json'),
  th: () => import('./th.json'),
  ms: () => import('./ms.json'),
  km: () => import('./km.json'),
};

export async function loadLocaleData(lang) {
  if (!lang || lang === 'en' || translations[lang]) {
    return translations[lang] || translations.en;
  }
  if (localeLoaders[lang]) {
    try {
      const module = await localeLoaders[lang]();
      translations[lang] = module.default || module;
      return translations[lang];
    } catch (e) {
      console.warn('[Locales] Could not dynamically load locale "' + lang + '":', e);
    }
  }
  return translations.en;
}

/**
 * Resolve a nested key like "nav.home" from a translations dict.
 * Returns undefined if any segment is missing.
 */
function resolveKey(dict, key) {
  if (!dict || !key) return undefined;
  const keys = key.split('.');
  let result = dict;
  for (const k of keys) {
    if (result && typeof result === 'object' && k in result) {
      result = result[k];
    } else {
      return undefined;
    }
  }
  return result;
}

/**
 * Replace {{variable}} placeholders in a string with provided values.
 * Example: interpolate("Hello, {{name}}!", { name: "Trader" }) => "Hello, Trader!"
 */
function interpolate(template, variables) {
  if (!template || typeof template !== 'string' || !variables) return template;
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (match, varName) => {
    return variables[varName] !== undefined && variables[varName] !== null ? String(variables[varName]) : match;
  });
}

/**
 * Get a translated string for a given language and key.
 *
 * @param {string} lang - Locale code (e.g. 'en', 'ar', 'es')
 * @param {string} key - Dot-notation key (e.g. 'nav.home')
 * @param {string} [fallback] - Fallback string if key is not found in any locale
 * @param {Object} [variables] - Variables for interpolation (e.g. { name: 'Trader' })
 * @returns {string}
 */
export const getTranslation = (lang, key, fallback = '', variables = null) => {
  let resolvedFallback = fallback;
  let resolvedVars = variables;
  if (fallback && typeof fallback === 'object' && !Array.isArray(fallback)) {
    resolvedVars = fallback;
    resolvedFallback = '';
  }

  if (!key) {
    return resolvedVars && typeof resolvedFallback === 'string'
      ? interpolate(resolvedFallback, resolvedVars)
      : resolvedFallback;
  }

  // 1. Try the selected language if loaded
  const currentDict = translations[lang];
  let result = resolveKey(currentDict, key);

  // 2. Fallback to English if missing or not yet loaded
  if (result === undefined || result === null || result === '') {
    result = resolveKey(translations.en, key);
  }

  // 3. Final fallback
  if (result === undefined || result === null || result === '') {
    result = resolvedFallback || key;
  }

  // 4. Apply interpolation if variables provided
  if (resolvedVars && typeof result === 'string') {
    return interpolate(result, resolvedVars);
  }

  return result;
};