import { createClient, getCachedUser } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';
import { ResponsesManager } from '@/components/dashboard/responses-manager';
import type { Metadata } from 'next';
import type { Experience, ExperienceResponse } from '@/types/database';

export const metadata: Metadata = {
  title: 'Responses – Dashboard',
  robots: { index: false, follow: false },
};

export default async function ResponsesPage() {
  const user = await getCachedUser();
  if (!user) redirect(ROUTES.LOGIN);

  const supabase = await createClient();
  const [{ data: experiences }, { data: responsesData }] = await Promise.all([
    supabase
      .from('experiences')
      .select('id, title, type, recipient_name, token')
      .eq('user_id', user.id)
      .eq('is_deleted', false),
    supabase
      .from('experience_responses')
      .select('*, experiences!inner(user_id, is_deleted)')
      .eq('experiences.user_id', user.id)
      .eq('experiences.is_deleted', false)
      .order('created_at', { ascending: false }),
  ]);

  const responses = (responsesData || []) as ExperienceResponse[];

  return (
    <ResponsesManager
      responses={responses}
      experiences={(experiences || []) as unknown as Experience[]}
    />
  );
}
