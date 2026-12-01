import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import {
  ALLOWED_AVATAR_TYPES,
  MAX_AVATAR_SIZE_BYTES,
  MAX_AVATAR_SIZE_MB,
  STORAGE_BUCKETS,
} from '@/lib/constants';

const ALLOWED_EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

async function hasAllowedImageSignature(file: File): Promise<boolean> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (file.type === 'image/jpeg') {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (file.type === 'image/png') {
    return bytes.length >= 8
      && bytes[0] === 0x89
      && bytes[1] === 0x50
      && bytes[2] === 0x4e
      && bytes[3] === 0x47
      && bytes[4] === 0x0d
      && bytes[5] === 0x0a
      && bytes[6] === 0x1a
      && bytes[7] === 0x0a;
  }
  if (file.type === 'image/webp') {
    return String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF'
      && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP';
  }
  return false;
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const formData = await request.formData().catch(() => null);
  const file = formData?.get('avatar');

  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No image provided' }, { status: 400 });
  }

  if (!ALLOWED_AVATAR_TYPES.includes(file.type as (typeof ALLOWED_AVATAR_TYPES)[number])) {
    return NextResponse.json({ error: 'Avatar must be JPEG, PNG, or WebP' }, { status: 400 });
  }

  if (file.size > MAX_AVATAR_SIZE_BYTES) {
    return NextResponse.json(
      { error: `Avatar must be ${MAX_AVATAR_SIZE_MB}MB or smaller` },
      { status: 400 }
    );
  }

  if (!(await hasAllowedImageSignature(file))) {
    return NextResponse.json({ error: 'The selected file is not a valid supported image' }, { status: 400 });
  }

  const extension = ALLOWED_EXTENSIONS[file.type];
  const path = `${user.id}/avatar.${extension}`;

  const { data: existing } = await supabase
    .from('profiles')
    .select('avatar_url')
    .eq('id', user.id)
    .single();

  if (!existing) {
    return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
  }

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKETS.PROFILE_IMAGES)
    .upload(path, await file.arrayBuffer(), {
      contentType: file.type,
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    return NextResponse.json({ error: 'Failed to upload avatar' }, { status: 500 });
  }

  const { data: publicUrlData } = supabase.storage
    .from(STORAGE_BUCKETS.PROFILE_IMAGES)
    .getPublicUrl(path);

  const avatarUrl = `${publicUrlData.publicUrl}?t=${Date.now()}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase.from('profiles') as any)
    .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
    .eq('id', user.id)
    .select('id, email, full_name, avatar_url, bio, updated_at')
    .single();

  if (error || !data) {
    await supabase.storage.from(STORAGE_BUCKETS.PROFILE_IMAGES).remove([path]);
    return NextResponse.json({ error: 'Failed to update avatar' }, { status: 400 });
  }

  revalidatePath('/dashboard/profile');
  revalidatePath('/dashboard');
  const response = NextResponse.json({ profile: data });
  response.headers.set('Cache-Control', 'private, no-store');
  return response;
}
