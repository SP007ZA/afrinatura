import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { reviews } from '@/lib/db/schema';
import { publishAdminUpdate } from '@/lib/admin-realtime';

const schema = z.object({
  productId: z.string().uuid(),
  author: z.string().min(2),
  email: z.string().email().optional(),
  rating: z.number().int().min(1).max(5),
  title: z.string().optional(),
  body: z.string().min(10),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Please complete the review correctly.' }, { status: 400 });
  await db.insert(reviews).values({ ...parsed.data, status: 'pending' });
  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}
