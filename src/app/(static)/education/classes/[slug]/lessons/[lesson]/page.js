import ClassLesson from '@/rendering/education/views/ClassLesson';

export const metadata = {
  title: 'Class Lesson',
  robots: { index: false, follow: true },
};

export default async function ClassLessonPage({ params }) {
  const { slug, lesson } = await params;
  return <ClassLesson slug={decodeURIComponent(slug)} lessonId={decodeURIComponent(lesson)} />;
}
