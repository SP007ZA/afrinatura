import { z } from 'zod';

export const DEFAULT_VOLUME_DISCOUNTS = {
  twoBottlePercent: 5,
  threeBottlePercent: 10,
};

export const volumeDiscountsSchema = z.object({
  twoBottlePercent: z.number().int().min(0).max(99),
  threeBottlePercent: z.number().int().min(0).max(99),
});

export type VolumeDiscountSettings = z.infer<typeof volumeDiscountsSchema>;

export function getVolumeDiscountPercent(quantity: number, discounts: VolumeDiscountSettings): number {
  if (quantity >= 3) return discounts.threeBottlePercent;
  if (quantity >= 2) return discounts.twoBottlePercent;
  return 0;
}

export function getDiscountedUnitPriceCents(unitPriceCents: number, quantity: number, discounts: VolumeDiscountSettings): number {
  const discountPercent = getVolumeDiscountPercent(quantity, discounts);
  return Math.round(unitPriceCents * (100 - discountPercent) / 100);
}
