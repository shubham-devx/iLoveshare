import { createClient, getCachedUser } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';
import { AnalyticsDashboard } from '@/components/dashboard/analytics-dashboard';
import type { Metadata } from 'next';
import type { Experience } from '@/types/database';

export const metadata: Metadata = {
  title: 'Analytics – Dashboard',
  robots: { index: false, follow: false },
};

export default async function AnalyticsPage() {
  const user = await getCachedUser();
  if (!user) redirect(ROUTES.LOGIN);

  const supabase = await createClient();
  const { data: experiences } = await supabase
    .from('experiences')
    .select('id, title, status, view_count, response_count')
    .eq('user_id', user.id)
    .eq('is_deleted', false)
    .order('created_at', { ascending: false });

  return <AnalyticsDashboard experiences={(experiences || []) as Experience[]} />;
}
