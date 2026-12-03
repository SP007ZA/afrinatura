import { z } from 'zod';
import { SA_PROVINCES } from '@/lib/shipping';

export const customerAddressSchema = z.object({
  line1: z.string().trim().min(1, 'Enter your street address'),
  line2: z.string().optional(),
  suburb: z.string().trim().min(1, 'Enter your suburb'),
  city: z.string().trim().min(1, 'Enter your city or town'),
  province: z.enum(SA_PROVINCES, { errorMap: () => ({ message: 'Select a South African province' }) }),
  postalCode: z.string().trim().min(1, 'Enter your postal code'),
}).strict();

export type CustomerAddress = z.infer<typeof customerAddressSchema>;
