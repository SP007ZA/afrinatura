import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { enquiries } from '@/lib/db/schema';
import { publishAdminUpdate } from '@/lib/admin-realtime';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  subject: z.string().optional(),
  message: z.string().min(10),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Please complete the form correctly.' }, { status: 400 });
  await db.insert(enquiries).values(parsed.data);
  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}
