import { inArray } from 'drizzle-orm';
import { db } from '@/lib/db';
import { siteSettings } from '@/lib/db/schema';
import {
  DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS,
  DEFAULT_SHIPPING_VENDORS,
  shippingSettingsSchema,
  shippingVendorsSchema,
} from '@/lib/shipping';

export async function getShippingSettings() {
  const keys = ['freeShippingThresholdCents', 'shippingVendors'];
  const rows = await db.select({ key: siteSettings.key, value: siteSettings.value })
    .from(siteSettings)
    .where(inArray(siteSettings.key, keys));
  const stored = new Map(rows.map((row) => [row.key, row.value]));

  const thresholdValue = stored.get('freeShippingThresholdCents');
  const freeShippingThresholdCents = thresholdValue === undefined
    ? DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS
    : zodThreshold(thresholdValue);

  const vendorValue = stored.get('shippingVendors');
  const shippingVendors = vendorValue === undefined
    ? DEFAULT_SHIPPING_VENDORS
    : zodVendors(vendorValue);

  return shippingSettingsSchema.parse({ freeShippingThresholdCents, shippingVendors });
}

function zodThreshold(value: unknown): number {
  const parsed = shippingSettingsSchema.shape.freeShippingThresholdCents.safeParse(value);
  if (!parsed.success) {
    console.error('Stored free-shipping threshold is invalid', parsed.error);
    throw new Error('Stored shipping settings are invalid. Update them in the admin panel.');
  }
  return parsed.data;
}

function zodVendors(value: unknown) {
  const parsed = shippingVendorsSchema.safeParse(value);
  if (!parsed.success) {
    console.error('Stored shipping vendors are invalid', parsed.error);
    throw new Error('Stored shipping settings are invalid. Update them in the admin panel.');
  }
  return parsed.data;
}
