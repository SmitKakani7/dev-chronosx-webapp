"use client";
import { useApiData } from '@/rendering/recordedClasses/hooks/useApiData';
import { flattenLessons } from '@/rendering/recordedClasses/utils/curriculum';
import { studentClassesApi } from '@/services/recordedClasses/studentApi';

const FEATURED_COUNT = 3;

const totalOf = ({ data, meta }) => meta?.total ?? data?.length ?? 0;

/** The course shown under "Inside a lesson": only a free preview can be opened by everyone. */
async function loadPreview(courses) {
  for (const { slug } of courses) {
    const { data: course } = await studentClassesApi.get(slug);
    const lesson = flattenLessons(course.sections).find((item) => item.is_free_preview);
    if (lesson) return { course, lesson };
  }
  return null;
}

async function loadOverview() {
  const [all, free, featured] = await Promise.all([
    studentClassesApi.list({ limit: FEATURED_COUNT }),
    studentClassesApi.list({ is_free: true, limit: 1 }),
    studentClassesApi.list({ featured: true, limit: FEATURED_COUNT }),
  ]);
  return {
    data: {
      total: totalOf(all),
      freeTotal: totalOf(free),
      featured: featured.data?.length ? featured.data : all.data || [],
    },
  };
}

export function useOverviewData() {
  const overview = useApiData('education-overview', loadOverview);
  const featured = overview.data?.featured;
  const preview = useApiData(
    featured?.length ? `preview-${featured.map(({ id }) => id).join()}` : null,
    async () => ({ data: await loadPreview(featured) }),
  );
  return { ...overview, preview: preview.data };
}
