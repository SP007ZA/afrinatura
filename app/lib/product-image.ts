const STORAGE_KEY_PATTERN =
  /(?:^|\/)(uploads\/\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp))$/i;

export function getProductImageSrc(src: string | null | undefined): string | null {
  if (!src) return null;
  if (src.startsWith('/')) return src;

  try {
    const pathname = new URL(src).pathname;
    const match = pathname.match(STORAGE_KEY_PATTERN);
    if (match) {
      return `/api/media/${match[1].split('/').map(encodeURIComponent).join('/')}`;
    }
  } catch {
    return src;
  }

  return src;
}
