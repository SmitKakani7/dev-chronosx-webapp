import MyLearning from '@/rendering/education/views/MyLearning';
import { getCourses } from '@/services/educationService';

export const metadata = {
  title: 'My Learning',
  description: 'Continue your enrolled trading courses and track completed lessons.',
  robots: { index: false, follow: true },
};

export default async function MyLearningPage() {
  return <MyLearning courses={await getCourses()} />;
}
