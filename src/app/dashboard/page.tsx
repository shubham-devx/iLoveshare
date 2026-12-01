import { Suspense } from 'react';
import { createClient, getCachedUser, getCachedProfile } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';
import { DashboardOverview } from '@/components/dashboard/overview';
import DashboardLoading from './loading';
import type { Metadata } from 'next';
import type { Experience } from '@/types/database';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dashboard',
  robots: { index: false, follow: false },
};

async function DashboardOverviewLoader({ userId }: { userId: string }) {
  const supabase = await createClient();

  const [profile, allExperiencesResult, responsesResult] = await Promise.all([
    getCachedProfile(userId),
    supabase
      .from('experiences')
      .select('id, title, type, status, recipient_name, view_count, scheduled_at, created_at')
      .eq('user_id', userId)
      .eq('is_deleted', false)
      .order('created_at', { ascending: false }),
    supabase
      .from('experience_responses')
      .select('star_rating, experiences!inner(user_id, is_deleted)')
      .eq('experiences.user_id', userId)
      .eq('experiences.is_deleted', false),
  ]);

  const allExperiences = (allExperiencesResult.data || []) as Experience[];
  const recentExperiences = allExperiences.slice(0, 5);
  const totalExperiences = allExperiences.length;
  const totalViews = allExperiences.reduce((sum, e) => sum + (e.view_count || 0), 0);

  const nowIso = new Date().toISOString();
  const upcomingScheduled = allExperiences
    .filter((e) => e.scheduled_at && e.scheduled_at > nowIso)
    .sort((a, b) => (a.scheduled_at! > b.scheduled_at! ? 1 : -1))
    .slice(0, 3);

  const responses = (responsesResult.data || []) as Array<{ star_rating: number | null }>;
  const totalResponses = responses.length;
  const rated = responses.filter((r) => typeof r.star_rating === 'number' && r.star_rating > 0);
  const avgRating =
    rated.length > 0
      ? Number((rated.reduce((acc, r) => acc + (r.star_rating || 0), 0) / rated.length).toFixed(1))
      : 0;

  return (
    <DashboardOverview
      profile={profile}
      stats={{
        totalExperiences,
        totalViews,
        totalResponses,
        avgRating,
      }}
      recentExperiences={recentExperiences}
      upcomingScheduled={upcomingScheduled}
    />
  );
}

export default async function DashboardPage() {
  const user = await getCachedUser();

  if (!user) redirect(ROUTES.LOGIN);

  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardOverviewLoader userId={user.id} />
    </Suspense>
  );
}
