import Overview from '@/rendering/education/views/Overview';

export const metadata = {
  title: 'Education — Trading Academy & Guides',
  description: 'Practical courses on market structure, risk management, backtesting, arbitrage and AI chart analysis.',
  alternates: { canonical: '/education' },
};

export default function EducationPage() {
  return <Overview />;
}
