import { z } from 'zod';

const internalImagePath = /^\/api\/media\/uploads\/\d{4}\/[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(jpg|png|webp)$/i;

export const productImageUrlSchema = z.string().refine((value) => {
  if (internalImagePath.test(value)) return true;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}, 'Upload a valid product image');

export const productPayloadSchema = z.object({
  name: z.string().trim().min(2),
  slug: z.string().min(2).regex(/^[a-z0-9-]+$/),
  categoryId: z.string().uuid().nullable().optional(),
  shortDesc: z.string().nullable().optional(),
  longDesc: z.string().nullable().optional(),
  ingredientsMd: z.string().nullable().optional(),
  directionsMd: z.string().nullable().optional(),
  warningsMd: z.string().nullable().optional(),
  status: z.enum(['draft', 'live']),
  featured: z.boolean(),
  images: z.array(z.object({
    url: productImageUrlSchema,
    alt: z.string().optional(),
    sortOrder: z.number().int().optional(),
  })).min(1),
  variants: z.array(z.object({
    name: z.string().trim().min(1),
    sku: z.string().nullable().optional(),
    priceCents: z.number().int().min(1),
    compareAtCents: z.number().int().positive().nullable().optional(),
    stockQty: z.number().int().min(0),
    sortOrder: z.number().int().optional(),
  }).superRefine((variant, ctx) => {
    if (variant.compareAtCents != null && variant.compareAtCents <= variant.priceCents) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['compareAtCents'],
        message: 'Was price must be greater than the current price',
      });
    }
  })).min(1),
}).strict();
