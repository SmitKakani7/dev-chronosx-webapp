import Overview from '@/rendering/education/views/Overview';
import { getCategories, getCourses, getLesson } from '@/services/educationService';

export const metadata = {
  title: 'Education — Trading Academy & Guides',
  description: 'Practical courses on market structure, risk management, backtesting, arbitrage and AI chart analysis.',
};

export default async function EducationPage() {
  const [courses, categories, preview] = await Promise.all([
    getCourses(),
    getCategories(),
    getLesson('reading-market-structure', 'swings-and-trend'),
  ]);
  return <Overview courses={courses} categories={categories} preview={preview} />;
}
