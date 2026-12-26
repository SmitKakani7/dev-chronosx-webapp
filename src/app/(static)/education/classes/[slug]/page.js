import ClassDetail from '@/rendering/education/views/ClassDetail';
import { BASE_URL } from '@/lib/apiClient';
import { safeFetchJson } from '@/lib/serverFetch';

export async function generateMetadata({ params }) {
  const slug = decodeURIComponent((await params).slug);
  const path = encodeURIComponent(slug);
  // The page itself loads in the browser, because it depends on who is logged in.
  const { data } = await safeFetchJson(`${BASE_URL}/recorded-classes/${path}`, {
    timeoutMs: 3000,
    headers: { 'ngrok-skip-browser-warning': 'true' },
  });
  const item = data?.data;
  return {
    title: item?.title || 'Recorded Class',
    description: item?.short_description,
    alternates: { canonical: `/education/classes/${item?.slug ? encodeURIComponent(item.slug) : path}` },
  };
}

export default async function ClassPage({ params }) {
  return <ClassDetail slug={decodeURIComponent((await params).slug)} />;
}
