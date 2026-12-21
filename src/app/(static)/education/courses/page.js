import { Suspense } from 'react';
import { CourseGridSkeleton } from '@/rendering/education/components/Status';
import Catalogue from '@/rendering/education/views/Catalogue';

export const metadata = {
  title: 'All Trading Courses',
  description: 'Browse recorded trading courses by subject and level.',
};

export default function CoursesPage() {
  return <Suspense fallback={<CourseGridSkeleton />}><Catalogue /></Suspense>;
}
