import { NextResponse } from 'next/server';
import { z } from 'zod';
import { presignView } from '@/lib/s3';

export const dynamic = 'force-dynamic';

const keySchema = z.string().regex(
  /^uploads\/\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i,
);

export async function GET(_req: Request, { params }: { params: { key: string[] } }) {
  const key = params.key.join('/');
  if (!keySchema.safeParse(key).success) {
    return NextResponse.json(
      { error: 'Image not found' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    );
  }

  try {
    const url = await presignView(key);
    const image = await fetch(url, { cache: 'no-store' });
    const contentType = image.headers.get('content-type');
    if (!image.ok || !image.body || !contentType || !/^image\/(jpeg|png|webp)$/i.test(contentType)) {
      console.error('Unable to fetch image from object storage', { key, status: image.status });
      return NextResponse.json(
        { error: 'Unable to load image' },
        { status: 502, headers: { 'Cache-Control': 'no-store' } },
      );
    }

    return new NextResponse(image.body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'private, no-store, no-cache, max-age=0, must-revalidate',
        Pragma: 'no-cache',
        Expires: '0',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (error) {
    console.error('Unable to load image from object storage', error);
    return NextResponse.json(
      { error: 'Unable to load image' },
      { status: 502, headers: { 'Cache-Control': 'no-store' } },
    );
  }
}
