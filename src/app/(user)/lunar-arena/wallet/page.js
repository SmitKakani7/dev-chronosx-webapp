import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

export default async function WalletPage({ searchParams }) {
  const headerStore = await headers();
  const locale = headerStore.get('x-lunarwolf-lang') || 'en';
  const params = new URLSearchParams();
  const resolved = (await searchParams) || {};

  Object.entries(resolved).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((v) => params.append(key, v));
    } else if (value !== undefined) {
      params.set(key, value);
    }
  });

  params.set('tab', 'wallet');
  redirect(`/${locale}/profile?${params.toString()}`);
}
