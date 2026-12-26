import { Suspense } from 'react';
import { CourseGridSkeleton } from '@/rendering/education/components/Status';
import Catalogue from '@/rendering/education/views/Catalogue';

export const metadata = {
  title: 'All Trading Courses',
  description: 'Browse courses in forex, algorithmic trading, arbitrage and AI trading by subject and level.',
  alternates: { canonical: '/education/courses' },
};

export default function CoursesPage() {
  return <Suspense fallback={<CourseGridSkeleton />}><Catalogue /></Suspense>;
}
