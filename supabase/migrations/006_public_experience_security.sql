-- Public share links are granted through Supabase RLS, but media objects remain private.
-- Signed URLs are issued only by the server after publication checks.
CREATE INDEX IF NOT EXISTS idx_experiences_public_token_lookup
  ON public.experiences (token, status, is_deleted, expires_at);

UPDATE storage.buckets
SET public = false
WHERE id IN ('experience-photos', 'experience-pdfs', 'experience-audio');

-- Remove broad public object reads if any were created outside migrations.
DROP POLICY IF EXISTS "Public can read photos" ON storage.objects;
DROP POLICY IF EXISTS "Public can read PDFs" ON storage.objects;
DROP POLICY IF EXISTS "Public can read audio" ON storage.objects;

-- Owner-only object access for experience media.
DROP POLICY IF EXISTS "Users can upload own experience media" ON storage.objects;
CREATE POLICY "Users can upload own experience media"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id IN ('experience-photos', 'experience-pdfs', 'experience-audio')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can read own experience media" ON storage.objects;
CREATE POLICY "Users can read own experience media"
  ON storage.objects FOR SELECT
  USING (
    bucket_id IN ('experience-photos', 'experience-pdfs', 'experience-audio')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own experience media" ON storage.objects;
CREATE POLICY "Users can update own experience media"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id IN ('experience-photos', 'experience-pdfs', 'experience-audio')
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id IN ('experience-photos', 'experience-pdfs', 'experience-audio')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own experience media" ON storage.objects;
CREATE POLICY "Users can delete own experience media"
  ON storage.objects FOR DELETE
  USING (
    bucket_id IN ('experience-photos', 'experience-pdfs', 'experience-audio')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Public experiences are readable only while published and non-deleted.
DROP POLICY IF EXISTS "Public can view published experiences by token" ON public.experiences;
CREATE POLICY "Public can view published experiences by token"
  ON public.experiences FOR SELECT
  USING (
    status = 'published'
    AND is_deleted = FALSE
    AND (expires_at IS NULL OR expires_at > NOW())
  );

-- Public attachment rows and response writes remain tied to published, non-deleted experiences.
DROP POLICY IF EXISTS "Public can view attachments of published experiences" ON public.experience_attachments;
CREATE POLICY "Public can view attachments of published experiences"
  ON public.experience_attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.experiences
      WHERE id = experience_attachments.experience_id
        AND status = 'published'
        AND is_deleted = FALSE
        AND (expires_at IS NULL OR expires_at > NOW())
    )
  );
