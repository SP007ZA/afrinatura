// src/lib/client/upload.ts
// Client-only. Do not import from server components or route handlers.
'use client';

async function optimizeBannerImage(file: File): Promise<File> {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Unable to prepare the banner image');
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    const optimized = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Unable to compress the banner image'));
      }, 'image/webp', 0.82);
    });
    if (optimized.type !== 'image/webp') {
      throw new Error('This browser cannot compress banner images as WebP');
    }
    const filename = file.name.replace(/\.[^.]+$/, '') || 'banner';
    return new File([optimized], `${filename}.webp`, { type: 'image/webp' });
  } finally {
    image.close();
  }
}

export async function uploadImage(file: File, options: { optimizeForBanner?: boolean } = {}): Promise<string> {
  const uploadFile = options.optimizeForBanner ? await optimizeBannerImage(file) : file;

  // 1. Ask our server for a presigned PUT URL
  const res = await fetch('/api/admin/upload/presign', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename: uploadFile.name, contentType: uploadFile.type }),
  });
  const response = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(typeof response?.error === 'string' ? response.error : 'Failed to get upload URL');
  }
  if (typeof response?.uploadUrl !== 'string' || typeof response?.publicUrl !== 'string') {
    throw new Error('The server returned an invalid upload URL response');
  }
  const { uploadUrl, publicUrl } = response as { uploadUrl: string; publicUrl: string };

  // 2. PUT the file straight to S3 / R2 (never touches our server)
  const put = await fetch(uploadUrl, {
    method: 'PUT',
    body: uploadFile,
    headers: { 'Content-Type': uploadFile.type },
  });
  if (!put.ok) throw new Error(`Image upload failed (${put.status})`);

  // 3. Return the public URL to store in productImages.url
  return publicUrl;
}