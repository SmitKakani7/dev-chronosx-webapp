import { Suspense } from 'react';
import { CourseGridSkeleton } from '@/rendering/education/components/Status';
import Catalogue from '@/rendering/education/views/Catalogue';
import { findCategory } from '@/rendering/education/utils/subjects';
import { getCategories } from '@/services/educationService';

export async function generateMetadata({ params }) {
<<<<<<< Updated upstream
  const { slug } = await params;
  const category = findCategory(await getCategories(), slug);
  return { title: category ? `${category.name} Courses` : 'Trading Courses' };
=======
  const { category } = await findCategory(params);
  if (!category) return {};
  return {
    title: `${category.name} Courses`,
    description: category.description,
    alternates: { canonical: `/education/categories/${category.slug}` },
  };
>>>>>>> Stashed changes
}

export default async function CategoryPage({ params }) {
  const { slug } = await params;
  return <Suspense fallback={<CourseGridSkeleton />}><Catalogue key={slug} categorySlug={slug} /></Suspense>;
}
