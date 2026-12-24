import Catalogue from '@/rendering/education/views/Catalogue';
import { getCategories, getCourses } from '@/services/educationService';

export const metadata = {
  title: 'All Trading Courses',
  description: 'Browse courses in forex, algorithmic trading, arbitrage and AI trading by subject and level.',
};

export default async function CoursesPage() {
  const [courses, categories] = await Promise.all([getCourses(), getCategories()]);
  return <Catalogue courses={courses} categories={categories} />;
}
