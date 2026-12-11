import "server-only";
import { serviceClient } from "@/lib/supabase/server";

export const IMAGE_BUCKET = "images";

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export type UploadResult = { url: string; error?: undefined } | { url?: undefined; error: string };

/** Creates the public image bucket if this project does not have it yet (idempotent). */
async function ensureBucket(): Promise<void> {
  const { error } = await serviceClient().storage.createBucket(IMAGE_BUCKET, {
    public: true,
    fileSizeLimit: MAX_BYTES,
    allowedMimeTypes: TYPES,
  });
  if (error && !/already exists|duplicate/i.test(error.message)) throw new Error(error.message);
}

export const publicUrl = (path: string, version?: string | number) => {
  const { data } = serviceClient().storage.from(IMAGE_BUCKET).getPublicUrl(path);
  return version === undefined ? data.publicUrl : `${data.publicUrl}?v=${encodeURIComponent(String(version))}`;
};

/** Validates and uploads one image, replacing whatever is at `path`. Returns its public address. */
export async function uploadImage(path: string, file: File): Promise<UploadResult> {
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a photo first." };
  if (!TYPES.includes(file.type)) return { error: "Use a JPEG, PNG or WebP photo." };
  if (file.size > MAX_BYTES) return { error: "That photo is too large (2 MB at most)." };

  const bytes = Buffer.from(await file.arrayBuffer());
  const upload = () => serviceClient().storage.from(IMAGE_BUCKET).upload(path, bytes, { contentType: file.type, upsert: true, cacheControl: "3600" });

  let { error } = await upload();
  if (error && /bucket not found/i.test(error.message)) {
    await ensureBucket();
    ({ error } = await upload());
  }
  if (error) return { error: error.message };
  return { url: publicUrl(path, Date.now()) };
}

export async function removeImage(path: string): Promise<void> {
  await serviceClient().storage.from(IMAGE_BUCKET).remove([path]);
}
