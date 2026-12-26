import MyClasses from '@/rendering/education/views/MyClasses';

export const metadata = {
  title: 'My Classes',
  description: 'Continue your recorded classes and see your class payments.',
  alternates: { canonical: '/education/my-classes' },
  robots: { index: false, follow: true },
};

export default function MyClassesPage() {
  return <MyClasses />;
}
