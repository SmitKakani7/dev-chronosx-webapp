import { notFound } from 'next/navigation';
import CourseDetail from '@/rendering/education/views/CourseDetail';
import { getCourse, getRelatedCourses } from '@/services/educationService';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return {};
  return { title: course.title, description: course.shortDescription };
}

export default async function CoursePage({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) notFound();
  return <CourseDetail course={course} related={await getRelatedCourses(slug)} />;
}
