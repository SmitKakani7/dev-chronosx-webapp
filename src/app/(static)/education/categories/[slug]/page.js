import { notFound } from 'next/navigation';
import Catalogue from '@/rendering/education/views/Catalogue';
import { getCategories, getCourses } from '@/services/educationService';

async function findCategory(params) {
  const { slug } = await params;
  const categories = await getCategories();
  return { categories, category: categories.find((item) => item.slug === slug) };
}

export async function generateMetadata({ params }) {
  const { category } = await findCategory(params);
  if (!category) return {};
  return { title: `${category.name} Courses`, description: category.description };
}

export default async function CategoryPage({ params }) {
  const { categories, category } = await findCategory(params);
  if (!category) notFound();
  return <Catalogue key={category.slug} courses={await getCourses()} categories={categories} category={category} />;
}
