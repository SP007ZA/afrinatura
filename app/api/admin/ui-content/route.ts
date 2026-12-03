import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { db } from '@/lib/db';
import { siteUiContent } from '@/lib/db/schema';
import { recordStaffActivity, requirePermission } from '@/lib/rbac';
import { getSiteUiSections } from '@/lib/site-ui-content';
import type { SiteUiSectionKey } from '@/lib/site-ui-types';

const sectionKeys = ['our-story', 'explore', 'customer-care'] as const;
const pageSlugs = ['about', 'faq', 'contact', 'shipping-returns', 'privacy', 'terms', 'cookies'] as const;

const hrefSchema = z.string().trim().min(1).refine((value) => {
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:';
  } catch {
    return false;
  }
}, 'Use an internal path or an http(s) URL');

const itemSchema = z.object({
  id: z.string().uuid(),
  label: z.string().trim().min(1),
  href: hrefSchema,
  pageSlug: z.enum(pageSlugs).nullable(),
  pageTitle: z.string().trim().nullable(),
  pageContent: z.string().nullable(),
  sortOrder: z.number().int(),
  visible: z.boolean(),
}).strict();

const sectionSchema = z.object({
  key: z.enum(sectionKeys),
  title: z.string().trim().min(1),
  sortOrder: z.number().int(),
  items: z.array(itemSchema),
}).strict();

const payloadSchema = z.object({
  sections: z.array(sectionSchema).length(3),
}).strict().superRefine(({ sections }, ctx) => {
  if (new Set(sections.map((section) => section.key)).size !== sectionKeys.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Each navigation section must appear once' });
  }
  const ids = sections.flatMap((section) => section.items.map((item) => item.id));
  if (new Set(ids).size !== ids.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Navigation item IDs must be unique' });
  }
  const pageKeys = sections.flatMap((section) => section.items.flatMap((item) => item.pageSlug ? [item.pageSlug] : []));
  if (new Set(pageKeys).size !== pageKeys.length) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'Each editable page can only be assigned to one link' });
  }
});

export async function GET() {
  const guard = await requirePermission('content.read');
  if (!guard.ok) return guard.response;
  return NextResponse.json({ sections: await getSiteUiSections() });
}

export async function PUT(req: NextRequest) {
  const guard = await requirePermission('content.update');
  if (!guard.ok) return guard.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid UI content', details: parsed.error.flatten() }, { status: 400 });
  }
  const sections = parsed.data.sections;
  const sectionFor = (key: SiteUiSectionKey) => {
    const section = sections.find((item) => item.key === key);
    if (!section) throw new Error(`Missing UI section: ${key}`);
    return section;
  };
  const upsert = (key: SiteUiSectionKey) => {
    const { title, items, sortOrder } = sectionFor(key);
    return db.insert(siteUiContent).values({ key, title, items, sortOrder, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteUiContent.key,
        set: { title, items, sortOrder, updatedAt: new Date() },
      });
  };

  await db.batch([
    upsert('our-story'),
    upsert('explore'),
    upsert('customer-care'),
  ]);
  await recordStaffActivity(guard.userId, 'update', 'site_ui_content');
  revalidatePath('/', 'layout');
  return NextResponse.json({ sections });
}
