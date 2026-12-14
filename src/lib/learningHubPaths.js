import { headers } from 'next/headers';
import { normalizeLocale } from '@/locales';

export async function getLearningHubPath() {
  const locale = normalizeLocale((await headers()).get('x-lunarwolf-lang'));
  return locale ? `/${locale}/blog` : '/blog';
}
