import LearnShell from '@/rendering/recordedClasses/student/LearnShell';

export default async function LearnLayout({ children, params }) {
  const { slug } = await params;
  return <LearnShell slug={slug}>{children}</LearnShell>;
}
