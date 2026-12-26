import MyLearning from '@/rendering/education/views/MyLearning';

export const metadata = {
  title: 'My Learning',
  description: 'Continue your enrolled trading courses and track completed lessons.',
  alternates: { canonical: '/education/my-learning' },
  robots: { index: false, follow: true },
};

export default function MyLearningPage() {
  return <MyLearning />;
}
