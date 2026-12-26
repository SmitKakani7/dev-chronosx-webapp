import CourseDetail from '@/rendering/education/views/CourseDetail';
import { getCourse } from '@/services/educationService';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  if (!course) return { title: 'Course' };
  return {
    title: course.title,
    description: course.short_description,
    alternates: { canonical: `/education/courses/${encodeURIComponent(course.slug)}` },
  };
}

export default async function CoursePage({ params }) {
  const { slug } = await params;
  return <CourseDetail key={slug} slug={slug} />;
}
