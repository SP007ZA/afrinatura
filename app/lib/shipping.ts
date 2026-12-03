import { z } from 'zod';

export const SA_PROVINCES = [
  'Gauteng',
  'Western Cape',
  'KwaZulu-Natal',
  'Eastern Cape',
  'Free State',
  'Limpopo',
  'Mpumalanga',
  'North West',
  'Northern Cape',
] as const;

export type SAProvince = typeof SA_PROVINCES[number];

const provinceRatesSchema = z.object({
  Gauteng: z.number().int().min(0),
  'Western Cape': z.number().int().min(0),
  'KwaZulu-Natal': z.number().int().min(0),
  'Eastern Cape': z.number().int().min(0),
  'Free State': z.number().int().min(0),
  Limpopo: z.number().int().min(0),
  Mpumalanga: z.number().int().min(0),
  'North West': z.number().int().min(0),
  'Northern Cape': z.number().int().min(0),
}).strict();

export const shippingVendorSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  rates: provinceRatesSchema,
});

export const shippingVendorsSchema = z.array(shippingVendorSchema).min(1, 'Add at least one shipping vendor');

export const shippingSettingsSchema = z.object({
  freeShippingThresholdCents: z.number().int().min(0),
  shippingVendors: shippingVendorsSchema,
});

export type ShippingVendor = z.infer<typeof shippingVendorSchema>;
export type ShippingSettings = z.infer<typeof shippingSettingsSchema>;

export const DEFAULT_FREE_SHIPPING_THRESHOLD_CENTS = 150000;

export const DEFAULT_SHIPPING_VENDORS: ShippingVendor[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    name: 'The Courier Guy',
    rates: {
      Gauteng: 9900,
      'Western Cape': 12900,
      'KwaZulu-Natal': 12900,
      'Eastern Cape': 14900,
      'Free State': 14900,
      Limpopo: 14900,
      Mpumalanga: 14900,
      'North West': 14900,
      'Northern Cape': 15900,
    },
  },
];

export function shippingFor(
  province: SAProvince,
  subtotalCents: number,
  vendor: ShippingVendor,
  freeShippingThresholdCents: number,
): number {
  if (subtotalCents >= freeShippingThresholdCents) return 0;
  return vendor.rates[province];
}
