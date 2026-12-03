import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requirePermission } from '@/lib/rbac';
import { presignUpload } from '@/lib/s3';

const requestSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
}).strict();

const extensions: Record<z.infer<typeof requestSchema>['contentType'], string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

export async function POST(req: NextRequest) {
  const guard = await requirePermission('media.create');
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Unsupported image file' }, { status: 400 });
  }

  try {
    const result = await presignUpload(parsed.data.contentType, extensions[parsed.data.contentType]);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Missing upload configuration:')) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    console.error('Unable to create presigned image upload URL', error);
    return NextResponse.json({ error: 'Unable to create upload URL. Check the S3-compatible storage configuration.' }, { status: 502 });
  }
}
