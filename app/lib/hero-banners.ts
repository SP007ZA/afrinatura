import { z } from 'zod';
import { productImageUrlSchema } from '@/lib/product-validation';

const bannerImageUrlSchema = z.string().trim().min(1).max(2048).refine(
  (value) => productImageUrlSchema.safeParse(value).success,
  'Upload a valid banner image',
);

const bannerLinkSchema = z.string().trim().min(1).max(2048).refine((value) => {
  if (value.startsWith('/') && !value.startsWith('//') && !value.startsWith('/\\')) return true;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}, 'Use a site path or an HTTPS link');

export const heroBannerSchema = z.object({
  id: z.string().uuid(),
  imageUrl: bannerImageUrlSchema,
  imageAlt: z.string().trim().min(1).max(200),
  title: z.string().trim().min(1).max(80),
  heading: z.string().trim().min(1).max(160),
  description: z.string().trim().max(400),
  linkLabel: z.string().trim().min(1).max(60),
  linkUrl: bannerLinkSchema,
});

export const heroBannersSchema = z.array(heroBannerSchema);

export type HeroBanner = z.infer<typeof heroBannerSchema>;

export const HERO_BANNERS_SETTING_KEY = 'homeHeroBanners';
