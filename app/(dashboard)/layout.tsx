import {redirect} from 'next/navigation';import {getValidSession} from '@/lib/auth';import DashboardLayout from '@/components/DashboardLayout';
export default async function Layout({children}:{children:React.ReactNode}){const session=await getValidSession();if(!session)redirect('/login');return <DashboardLayout session={session}>{children}</DashboardLayout>}
