import { cookies } from 'next/headers';
import StaticLayout from '../(static)/layout';
import UserLayout from '../(user)/layout';

/**
 * Recorded classes are open to guests and to signed-in users.
 * Guests get the public header and footer; signed-in users keep the dashboard sidebar.
 */
export default async function LearningLayout({ children }) {
  const isLoggedIn = Boolean((await cookies()).get('auth_token')?.value);
  if (isLoggedIn) return <UserLayout>{children}</UserLayout>;
  return (
    <StaticLayout>
      <div className="container" style={{ paddingTop: 120, paddingBottom: 64 }}>{children}</div>
    </StaticLayout>
  );
}
