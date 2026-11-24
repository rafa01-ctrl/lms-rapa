import { getSession } from '@/lib/auth';
import { redirect } from 'next/navigation';
import UbahPassword from '@/components/UbahPassword';

export default async function Page() {
  const s = await getSession();
  if (!s) redirect('/login');
  return <UbahPassword role={s.role} />;
}
