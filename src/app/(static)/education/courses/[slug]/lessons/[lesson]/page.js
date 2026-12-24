import { notFound } from 'next/navigation';
import Lesson from '@/rendering/education/views/Lesson';
import { getLesson } from '@/services/educationService';

export async function generateMetadata({ params }) {
  const { slug, lesson } = await params;
  const result = await getLesson(slug, lesson);
  if (!result) return {};
  return { title: `${result.lesson.title} — ${result.course.title}`, description: result.lesson.summary };
}

export default async function LessonPage({ params }) {
  const { slug, lesson } = await params;
  const result = await getLesson(slug, lesson);
  if (!result) notFound();
  return <Lesson course={result.course} lesson={result.lesson} />;
}
