import { Suspense } from 'react';
import AdminGate from '@/rendering/recordedClasses/admin/AdminGate';
import { TableSkeleton } from '@/rendering/recordedClasses/shared/ui';

export const metadata = { title: 'Manage Recorded Classes', robots: { index: false } };

export default function AdminRecordedClassesLayout({ children }) {
  return (
    <AdminGate>
      <Suspense fallback={<TableSkeleton />}>{children}</Suspense>
    </AdminGate>
  );
}
