import { Suspense } from 'react';
import { CourseGridSkeleton } from '@/rendering/education/components/Status';
import Catalogue from '@/rendering/education/views/Catalogue';
import { findCategory } from '@/rendering/education/utils/subjects';
import { getCategories } from '@/services/educationService';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const category = findCategory(await getCategories(), slug);
  if (!category) return { title: 'Trading Courses' };
  return {
    title: `${category.name} Courses`,
    ...(category.description && { description: category.description }),
    alternates: { canonical: `/education/categories/${encodeURIComponent(category.slug)}` },
  };
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  return <Suspense fallback={<CourseGridSkeleton />}><Catalogue key={slug} categorySlug={slug} /></Suspense>;
}
