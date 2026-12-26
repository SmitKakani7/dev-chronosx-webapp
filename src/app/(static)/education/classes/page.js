import ClassCatalogue from '@/rendering/education/views/ClassCatalogue';

export const metadata = {
  title: 'Recorded Trading Classes',
  description: 'Watch recorded trading classes at your own pace. Free and paid classes by subject and level.',
  alternates: { canonical: '/education/classes' },
};

export default function ClassesPage() {
  return <ClassCatalogue />;
}
