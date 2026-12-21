import ClassPage from '@/rendering/recordedClasses/student/ClassPage';

export const metadata = { title: 'Recorded Class' };

export default async function RecordedClassPage({ params }) {
  const { slug } = await params;
  return <ClassPage key={slug} slug={slug} />;
}
