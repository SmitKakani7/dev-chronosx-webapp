import LessonPlayer from '@/rendering/recordedClasses/student/LessonPlayer';

export const metadata = { title: 'Lesson' };

export default async function LessonPage({ params }) {
  const { lessonId } = await params;
  return <LessonPlayer lessonId={lessonId} />;
}
