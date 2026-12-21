import AdminClassShell from '@/rendering/recordedClasses/admin/AdminClassShell';

export default async function AdminClassLayout({ children, params }) {
  const { id } = await params;
  return <AdminClassShell key={id} classId={id}>{children}</AdminClassShell>;
}
