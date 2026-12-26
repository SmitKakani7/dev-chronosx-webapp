import LessonPlayer from '@/rendering/recordedClasses/student/LessonPlayer';
import { getCourse } from '@/services/educationService';

export async function generateMetadata({ params }) {
<<<<<<< Updated upstream
  const { slug } = await params;
  const course = await getCourse(slug);
  return { title: course ? `Lesson — ${course.title}` : 'Lesson', robots: { index: false, follow: true } };
=======
  const { slug, lesson } = await params;
  const result = await getLesson(slug, lesson);
  if (!result) return {};
  return {
    title: `${result.lesson.title} — ${result.course.title}`,
    description: result.lesson.summary,
    alternates: { canonical: `/education/courses/${result.course.slug}/lessons/${result.lesson.slug}` },
  };
>>>>>>> Stashed changes
}

export default async function LessonPage({ params }) {
  const { lesson } = await params;
  return <LessonPlayer lessonId={lesson} />;
}
