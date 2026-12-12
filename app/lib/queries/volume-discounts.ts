import { eq } from 'drizzle-orm';
import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import {
  DEFAULT_VOLUME_DISCOUNTS,
  volumeDiscountsSchema,
} from '@/lib/volume-discounts';

export const VOLUME_DISCOUNTS_SETTING_KEY = 'volumeDiscounts';

export async function getVolumeDiscountSettings() {
  const [setting] = await db.select({ value: siteSettings.value })
    .from(siteSettings)
    .where(eq(siteSettings.key, VOLUME_DISCOUNTS_SETTING_KEY))
    .limit(1);

  if (!setting) return DEFAULT_VOLUME_DISCOUNTS;

  const parsed = volumeDiscountsSchema.safeParse(setting.value);
  if (!parsed.success) {
    console.error('Stored volume discount settings are invalid', parsed.error);
    throw new Error('Stored volume discount settings are invalid. Update them in the admin panel.');
  }
  return parsed.data;
}
