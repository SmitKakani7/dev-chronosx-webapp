import LearnShell from '@/rendering/recordedClasses/student/LearnShell';

/** Keeps the course and lesson list loaded while the student moves between lessons. */
export default async function LessonsLayout({ children, params }) {
  const { slug } = await params;
  return <LearnShell slug={slug}>{children}</LearnShell>;
}
