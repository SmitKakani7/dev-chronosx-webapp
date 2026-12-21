// Server-side reads for page metadata and the sitemap. The pages themselves load their data in
// the browser (see services/recordedClasses). Never throws: a page must render when the API is down.
import { BASE_URL } from '@/lib/apiClient';
import { toCategories } from '@/rendering/education/utils/subjects';

const REVALIDATE_SECONDS = 600;
const TIMEOUT_MS = 5000;
const PAGE_LIMIT = 20;
const MAX_PAGES = 25;

async function readPublic(path) {
  try {
    const response = await fetch(`${BASE_URL}${path}`, {
      headers: { accept: 'application/json', 'ngrok-skip-browser-warning': 'true' },
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

export async function getCourse(slug) {
  return (await readPublic(`/recorded-classes/${encodeURIComponent(slug)}`))?.data || null;
}

export async function getCategories() {
  return toCategories((await readPublic('/recorded-classes/categories'))?.data);
}

/** Every published course, for the sitemap. */
export async function getAllCourses() {
  const courses = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const result = await readPublic(`/recorded-classes?page=${page}&limit=${PAGE_LIMIT}`);
    courses.push(...(result?.data || []));
    if (page >= (result?.meta?.pages || 0)) break;
  }
  return courses;
}
