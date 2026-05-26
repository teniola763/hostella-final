/**
 * avatar.ts
 * Helper functions for uploading and managing user avatars.
 * Avatars are stored in Supabase Storage in the 'avatars' bucket
 * with each user having their own folder: {userId}/{filename}
 */
// @ts-ignore
import { supabase } from '@/db/supabase';

const BUCKET = 'avatars';

/**
 * Uploads an avatar image to Supabase Storage and updates the
 * user's profile.avatar_url. Returns the public URL.
 */
export async function uploadAvatar(
  userId: string,
  file: File
): Promise<{ url: string | null; error: string | null }> {
  // Validate file type
  if (!file.type.startsWith('image/')) {
    return { url: null, error: 'Please upload an image file (PNG, JPG, etc.)' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { url: null, error: 'Image must be under 5MB' };
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const path = `${userId}/avatar-${Date.now()}.${ext}`;

  // Upload to storage
  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: true,
    });

  if (uploadError) {
    console.error('Upload error:', uploadError);
    return { url: null, error: uploadError.message };
  }

  // Get public URL
  const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path);
  const publicUrl = urlData.publicUrl;

  // Update profile with the new avatar URL
  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: publicUrl })
    .eq('id', userId);

  if (updateError) {
    return { url: null, error: updateError.message };
  }

  return { url: publicUrl, error: null };
}

/** Removes the user's current avatar */
export async function removeAvatar(userId: string): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('profiles')
    .update({ avatar_url: null })
    .eq('id', userId);

  return { error: error?.message || null };
}