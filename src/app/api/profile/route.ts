import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { profileUpdateSchema } from '@/lib/validations';
import { revalidatePath } from 'next/cache';

/**
 * PATCH /api/profile
 * Updates only the authenticated user's own profile (full_name, bio).
 * Never trusts any client-supplied user ID.
 */
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || 'Invalid profile input' },
      { status: 400 }
    );
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.from('profiles') as any)
    .update({
      ...parsed.data,
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id)
    .select('id, email, full_name, bio, avatar_url, updated_at')
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message || 'Failed to update profile' },
      { status: 400 }
    );
  }

  revalidatePath('/dashboard/profile');
  revalidatePath('/dashboard');
  const response = NextResponse.json({ profile: data });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}

export async function DELETE() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase.from('profiles') as any)
    .update({
      is_deleted: true,
      deleted_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .eq('id', user.id);

  if (error) {
    return NextResponse.json({ error: 'Failed to deactivate account' }, { status: 400 });
  }

  revalidatePath('/dashboard');
  return NextResponse.json({ success: true });
}
