import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { notFound } from 'next/navigation';
import { createAdminClient, createPublicClient } from '@/lib/supabase/server';
import { ExperienceViewer } from '@/components/experience/experience-viewer';
import { isFutureDate } from '@/lib/utils';
import { publicShareTokenSchema } from '@/lib/validations';
import type { Metadata } from 'next';
import type { Experience, ExperienceAttachment } from '@/types/database';

interface PageProps {
  params: Promise<{ token: string }>;
}

export const revalidate = 60;

const PUBLIC_EXPERIENCE_FIELDS =
  'id,user_id,title,type,recipient_type,recipient_name,sender_name,relationship,personal_greeting,message,theme,animations,music_enabled,music_url,response_type,custom_response_label,enable_star_rating,enable_written_feedback,token,status,scheduled_at,expires_at,published_at,view_count,response_count,is_deleted,passcode,language,event_details,milestones,scratch_message,creative_features,group_delivery,lock_after_response';

const PUBLIC_ATTACHMENT_FIELDS =
  'id,type,url,file_name,file_size,mime_type,storage_path,order_index';

type PublicAttachment = Pick<
  ExperienceAttachment,
  'id' | 'type' | 'url' | 'file_name' | 'file_size' | 'mime_type' | 'storage_path' | 'order_index'
>;

const getCachedPublicExperience = cache(async (token: string) => {
  const parsed = publicShareTokenSchema.safeParse(token);
  if (!parsed.success) return null;

  return unstable_cache(
    async () => {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from('experiences')
        .select(PUBLIC_EXPERIENCE_FIELDS)
        .eq('token', parsed.data)
        .eq('status', 'published')
        .is('is_deleted', false)
        .maybeSingle();

      if (error || !data) return null;
      const publicExperience = data as unknown as Experience;
      if (publicExperience.expires_at && new Date(publicExperience.expires_at) <= new Date()) return null;
      if (publicExperience.scheduled_at && new Date(publicExperience.scheduled_at) > new Date()) return null;
      return publicExperience;
    },
    ['public-experience', parsed.data],
    { revalidate: 60, tags: [`public-experience:${parsed.data}`] }
  )();
});

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { token } = await params;
  const experience = await getCachedPublicExperience(token);

  if (!experience) {
    return { title: 'Experience Not Found' };
  }

  return {
    title: `A special surprise for ${experience.recipient_name} from ${experience.sender_name}`,
    description: `Open this beautiful personalized experience created just for you on iLoveShares.`,
    robots: { index: false, follow: false },
    openGraph: {
      title: `💝 You have a special surprise!`,
      description: `${experience.sender_name} has created something beautiful just for you on iLoveShares.`,
    },
  };
}

export default async function ExperiencePage({ params }: PageProps) {
  const { token } = await params;
  const experience = await getCachedPublicExperience(token);

  if (!experience) {
    notFound();
  }
  const supabase = createPublicClient();
  const { data: rawAttachments } = await supabase
    .from('experience_attachments')
    .select(PUBLIC_ATTACHMENT_FIELDS)
    .eq('experience_id', experience.id)
    .order('order_index');

  const attachments: PublicAttachment[] = ((rawAttachments || []) as PublicAttachment[]);
  const admin = process.env.SUPABASE_SERVICE_ROLE_KEY ? await createAdminClient() : null;
  const signedAttachments = admin
    ? await Promise.all(
        attachments
          .filter((attachment) => Boolean(attachment.storage_path))
          .map(async (attachment) => {
            const bucket =
              attachment.type === 'photo'
                ? 'experience-photos'
                : attachment.type === 'pdf'
                  ? 'experience-pdfs'
                  : 'experience-audio';
            const { data } = await admin.storage
              .from(bucket)
              .createSignedUrl(attachment.storage_path!, 3600);
            return data?.signedUrl ? { ...attachment, url: data.signedUrl } : null;
          })
      )
    : [];
  const safeAttachments = signedAttachments.filter(
    (attachment): attachment is PublicAttachment => attachment !== null
  );

  // ── Fire-and-forget analytics + view count ──────────────────────────────
  // Do NOT await — the page renders immediately while this runs in background
  const writer = process.env.SUPABASE_SERVICE_ROLE_KEY
    ? await createAdminClient()
    : supabase;

  void Promise.allSettled([
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (writer.from('experience_analytics') as any).insert({
      experience_id: experience.id,
      event_type: 'view',
    }),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (writer.from('experiences') as any)
      .update({
        view_count: (experience.view_count || 0) + 1,
      })
      .eq('id', experience.id),
  ]).catch(() => {/* best-effort — never block page load */});

  const isScheduledFuture = isFutureDate(experience.scheduled_at);

  // Never send the bcrypt passcode hash to the client
  const {
    id: _internalExperienceId,
    user_id: _internalUserId,
    view_count: _internalViewCount,
    created_at: _internalCreatedAt,
    updated_at: _internalUpdatedAt,
    is_deleted: _internalDeleted,
    deleted_at: _internalDeletedAt,
    ...shareSafeExperience
  } = experience;

  const safeExperience = {
    ...shareSafeExperience,
    passcode: experience.passcode ? '__protected__' : null,
  };

  return (
    <ExperienceViewer
      experience={safeExperience}
      attachments={safeAttachments as ExperienceAttachment[]}
      initiallyScheduledFuture={isScheduledFuture}
    />
  );
}
