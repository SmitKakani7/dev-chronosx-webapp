import CourseDetail from '@/rendering/education/views/CourseDetail';
import { getCourse } from '@/services/educationService';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  return course ? { title: course.title, description: course.short_description } : { title: 'Course' };
}

export default async function CoursePage({ params }) {
  const { slug } = await params;
  return <CourseDetail key={slug} slug={slug} />;
}
