import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import { HERO_BANNERS_SETTING_KEY, heroBannersSchema } from '@/lib/hero-banners';

export async function getHeroBanners() {
  const [setting] = await db
    .select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, HERO_BANNERS_SETTING_KEY))
    .limit(1);

  if (!setting) return [];

  const parsed = heroBannersSchema.safeParse(setting.value);
  if (!parsed.success) {
    console.error('Stored homepage banners are invalid', parsed.error);
    throw new Error('Stored homepage banners are invalid. Update them in the admin panel.');
  }

  return parsed.data;
}
