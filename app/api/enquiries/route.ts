import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { db } from '@/lib/db';
import { enquiries } from '@/lib/db/schema';
import { publishAdminUpdate } from '@/lib/admin-realtime';
import { sendEnquiryAutoReply, sendEnquiryNotification } from '@/lib/email';

const schema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  subject: z.string().optional(),
  message: z.string().min(10),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Please complete the form correctly.' },
      { status: 400 },
    );
  }

  await db.insert(enquiries).values(parsed.data);

  try {
    const submittedAt = new Date().toLocaleString('en-ZA', {
      timeZone: 'Africa/Johannesburg',
    });

    await Promise.all([
      sendEnquiryNotification({ ...parsed.data, submittedAt }),
      sendEnquiryAutoReply(parsed.data.email, {
        name: parsed.data.name,
        subject: parsed.data.subject,
        message: parsed.data.message,
      }),
    ]);
  } catch (error) {
    // The enquiry is already saved — don't fail the request if email fails.
    console.error('[enquiries] Failed to send enquiry email:', error);
  }

  await publishAdminUpdate();
  return NextResponse.json({ ok: true });
}