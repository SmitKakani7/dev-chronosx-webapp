import { headers } from 'next/headers';
import { normalizeLocale } from '@/locales';

export async function getLearningHubPath() {
  const locale = normalizeLocale((await headers()).get('x-chronosx-lang'));
  return locale ? `/${locale}/blog` : '/blog';
}
