import { getCachedUser, getCachedProfile } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { ROUTES } from '@/lib/constants';
import { ProfileSettings } from '@/components/dashboard/profile-settings';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profile – Dashboard',
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const user = await getCachedUser();
  if (!user) redirect(ROUTES.LOGIN);

  const profile = await getCachedProfile(user.id);

  return <ProfileSettings profile={profile} userEmail={user.email || ''} />;
}
