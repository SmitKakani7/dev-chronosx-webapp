import Catalog from '@/rendering/recordedClasses/student/Catalog';

export const metadata = {
  title: 'Education',
  description: 'Browse recorded trading classes and learn at your own pace.',
};

export default function RecordedClassesPage() {
  return <Catalog />;
}
