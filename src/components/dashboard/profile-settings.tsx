'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Edit2, Save, Camera, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import type { Profile } from '@/types/database';

interface Props {
  profile: Profile | null;
  userEmail: string;
}

export function ProfileSettings({ profile, userEmail }: Props) {
  const [editing, setEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || '');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (avatarPreview?.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const initials = useMemo(
    () => ((fullName || userEmail || 'U')[0] || 'U').toUpperCase(),
    [fullName, userEmail]
  );

  const handleAvatarSelect = (file: File | undefined) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast.error('Avatar must be JPEG, PNG, or WebP');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Avatar must be 2MB or smaller');
      return;
    }
    setAvatarPreview((current) => {
      if (current?.startsWith('blob:')) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
    setAvatarFile(file);
  };

  const handleAvatarUpload = async () => {
    if (!avatarFile) return;
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.set('avatar', avatarFile);
      const res = await fetch('/api/profile/avatar', { method: 'POST', body: formData });
      const payload = (await res.json().catch(() => ({}))) as {
        profile?: Profile;
        error?: string;
      };
      if (!res.ok) {
        toast.error(payload.error || 'Failed to upload avatar');
        return;
      }
      if (payload.profile?.avatar_url) setAvatarUrl(payload.profile.avatar_url);
      setAvatarFile(null);
      setAvatarPreview(null);
      toast.success('Profile photo updated');
    } catch {
      toast.error('Network error while uploading avatar');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName.trim(), bio: bio.trim() }),
      });
      const payload = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        toast.error('Failed to update profile: ' + (payload.error || 'Unknown error'));
      } else {
        setFullName(fullName.trim());
        setBio(bio.trim());
        toast.success('Profile updated! 🎉');
        setEditing(false);
      }
    } catch {
      toast.error('Network error while updating profile. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl">
      <div className="mb-8">
        <h1 className="font-serif text-2xl font-bold text-brand-text mb-1">Your Profile</h1>
        <p className="text-brand-muted text-sm">Manage your personal information.</p>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-brand-surface rounded-2xl border border-brand-border p-6 shadow-soft"
      >
        {/* Avatar */}
        <div className="flex items-center gap-5 mb-6">
          <div className="relative">
            {avatarPreview || avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarPreview || avatarUrl}
                alt="Profile avatar"
                className="w-20 h-20 rounded-full object-cover border border-brand-border"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-primary to-brand-accent flex items-center justify-center text-white text-2xl font-bold">
                {initials}
              </div>
            )}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-brand-primary text-white flex items-center justify-center border-2 border-brand-surface"
              aria-label="Choose profile photo"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(event) => handleAvatarSelect(event.target.files?.[0])}
            />
          </div>
          <div>
            <h2 className="font-semibold text-brand-text text-lg">{fullName || 'Your Name'}</h2>
            <p className="text-brand-muted text-sm">{userEmail}</p>
            {avatarFile && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                loading={isUploading}
                onClick={handleAvatarUpload}
                className="mt-2"
              >
                <Upload className="w-3 h-3 mr-1" />
                Upload photo
              </Button>
            )}
          </div>
        </div>

        <div className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-brand-text mb-1.5">Full Name</label>
            {editing ? (
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                className="w-full h-11 px-4 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/40"
              />
            ) : (
              <p className="text-brand-text">{fullName || '—'}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-text mb-1.5">Email Address</label>
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-muted" />
              <span className="text-brand-muted text-sm">{userEmail}</span>
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">Verified</span>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-brand-text mb-1.5">Bio</label>
            {editing ? (
              <textarea
                value={bio}
                onChange={e => setBio(e.target.value)}
                rows={3}
                placeholder="Tell us a little about yourself..."
                className="w-full px-4 py-3 rounded-xl border border-brand-border bg-brand-background text-brand-text text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary/40 resize-none"
              />
            ) : (
              <p className="text-brand-muted text-sm">{bio || 'No bio added yet.'}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 mt-6">
          {editing ? (
            <>
              <Button onClick={handleSave} loading={isSaving} className="btn-primary">
                <Save className="w-4 h-4 mr-2" />
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)}>Cancel</Button>
            </>
          ) : (
            <Button onClick={() => setEditing(true)} variant="outline">
              <Edit2 className="w-4 h-4 mr-2" />
              Edit Profile
            </Button>
          )}
        </div>
      </motion.div>
    </div>
  );
}
