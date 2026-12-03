import { z } from 'zod';

export const socialLinkSchema = z.object({
  label: z.string().trim().min(1, 'Enter a social media name').max(40),
  url: z.string().trim().url('Enter a valid social media URL')
    .refine((value) => /^https?:\/\//i.test(value), 'Social media URLs must start with http:// or https://'),
});

export const socialLinksSchema = z.array(socialLinkSchema).max(20, 'You can add up to 20 social media links');
export type SocialLink = z.infer<typeof socialLinkSchema>;
