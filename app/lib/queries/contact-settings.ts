import { unstable_noStore as noStore } from 'next/cache';
import { inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import { socialLinksSchema } from '@/lib/social-links';
import type { SocialLink } from '@/lib/social-links';
import { z } from 'zod';

const contactSettingsSchema = z.object({
  contactEmail: z.string(),
  contactPhone: z.string(),
  physicalAddress: z.string(),
  socialLinks: socialLinksSchema,
});

export type ContactSettings = z.infer<typeof contactSettingsSchema>;

const defaults: ContactSettings = {
  contactEmail: 'info@afrinatura.co.za',
  contactPhone: '+27834985907',
  physicalAddress: '',
  socialLinks: [],
};

export async function getContactSettings(): Promise<ContactSettings> {
  noStore();
  const keys = Object.keys(defaults);
  const rows = await db.select({ key: siteSettings.key, value: siteSettings.value })
    .from(siteSettings)
    .where(inArray(siteSettings.key, keys));
  const stored = new Map(rows.map((row) => [row.key, row.value]));
  const values = Object.fromEntries(keys.map((key) => [key, stored.get(key) ?? defaults[key as keyof ContactSettings]]));
  const parsed = contactSettingsSchema.safeParse(values);
  if (!parsed.success) {
    console.error('Stored contact settings are invalid', parsed.error);
    throw new Error('Stored contact settings are invalid. Update them in the admin panel.');
  }
  return parsed.data;
}

export function googleMapsSearchUrl(address: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
}
