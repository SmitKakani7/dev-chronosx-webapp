import LessonPlayer from '@/rendering/recordedClasses/student/LessonPlayer';
import { getCourse } from '@/services/educationService';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const course = await getCourse(slug);
  return { title: course ? `Lesson — ${course.title}` : 'Lesson', robots: { index: false, follow: true } };
}

export default async function LessonPage({ params }) {
  const { lesson } = await params;
  return <LessonPlayer lessonId={lesson} />;
}
