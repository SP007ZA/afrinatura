import { unstable_noStore as noStore } from 'next/cache';
import { db } from '@/lib/db';
import { siteUiContent } from '@/lib/db/schema';
import type { EditableSitePage, SiteUiSection } from '@/lib/site-ui-types';

export const DEFAULT_SITE_UI_SECTIONS: SiteUiSection[] = [
  {
    key: 'our-story',
    title: 'Our story',
    sortOrder: 0,
    items: [
      {
        id: '00000000-0000-4000-8000-000000000001',
        label: 'Our story',
        href: '/about',
        pageSlug: 'about',
        pageTitle: 'Rooted in Africa. Made for wellness.',
        pageContent: 'Afrinatura brings traditional botanical knowledge together with thoughtful modern formulation, creating natural supplements for everyday health and balance.\n\nWe select purposeful ingredients, favour clear information, and serve our community throughout South Africa with care.',
        sortOrder: 0,
        visible: true,
      },
    ],
  },
  {
    key: 'explore',
    title: 'Explore',
    sortOrder: 1,
    items: [
      {
        id: '00000000-0000-4000-8000-000000000002',
        label: 'Shop products',
        href: '/#shop',
        pageSlug: null,
        pageTitle: null,
        pageContent: null,
        sortOrder: 0,
        visible: true,
      },
      {
        id: '00000000-0000-4000-8000-000000000003',
        label: 'FAQ',
        href: '/faq',
        pageSlug: 'faq',
        pageTitle: 'Frequently asked questions',
        pageContent: 'How do I use an Afrinatura product?\nFollow the directions on the product label and consult a healthcare provider if you are unsure.\n\nDo you deliver nationwide?\nYes. Delivery is available across South Africa through our listed shipping vendors.\n\nHow are shipping rates calculated?\nShipping is based on your province and order subtotal. Current vendor rates and free-shipping eligibility are shown at checkout.\n\nAre your supplements suitable during pregnancy?\nConsult your healthcare provider before use, especially if pregnant or taking medication.',
        sortOrder: 1,
        visible: true,
      },
      {
        id: '00000000-0000-4000-8000-000000000004',
        label: 'Contact us',
        href: '/contact',
        pageSlug: 'contact',
        pageTitle: 'How can we help?',
        pageContent: 'Afrinatura (Pty) Ltd\ninfo@afrinatura.co.za\n+27 83 498 5907',
        sortOrder: 2,
        visible: true,
      },
    ],
  },
  {
    key: 'customer-care',
    title: 'Customer care',
    sortOrder: 2,
    items: [
      {
        id: '00000000-0000-4000-8000-000000000005',
        label: 'Shipping & returns',
        href: '/shipping-returns',
        pageSlug: 'shipping-returns',
        pageTitle: 'Shipping & returns',
        pageContent: 'We deliver throughout South Africa. Available shipping vendors and delivery rates are listed on this page. The final rate is confirmed at checkout based on your delivery province and order subtotal.\n\nFor damaged or incorrect items, contact info@afrinatura.co.za promptly with your order number and photographs.',
        sortOrder: 0,
        visible: true,
      },
      {
        id: '00000000-0000-4000-8000-000000000006',
        label: 'Privacy policy',
        href: '/privacy',
        pageSlug: 'privacy',
        pageTitle: 'Privacy policy',
        pageContent: 'Afrinatura protects personal information used for orders, customer support and optional marketing communications. We collect only information needed to fulfil purchases and improve our service. Questions may be sent to info@afrinatura.co.za.',
        sortOrder: 1,
        visible: true,
      },
      {
        id: '00000000-0000-4000-8000-000000000007',
        label: 'Terms & conditions',
        href: '/terms',
        pageSlug: 'terms',
        pageTitle: 'Terms & conditions',
        pageContent: 'By placing an order, you confirm that product and shipping information has been reviewed and that delivery details are accurate. Supplement information is not a substitute for professional medical advice.',
        sortOrder: 2,
        visible: true,
      },
      {
        id: '00000000-0000-4000-8000-000000000008',
        label: 'Cookie policy',
        href: '/cookies',
        pageSlug: 'cookies',
        pageTitle: 'Cookie policy',
        pageContent: 'Afrinatura uses essential cookies for cart and account sessions. Analytics cookies are used only when Google Analytics is configured. You may control cookies through your browser settings.',
        sortOrder: 3,
        visible: true,
      },
    ],
  },
];

export async function getSiteUiSections(): Promise<SiteUiSection[]> {
  noStore();
  const rows = await db.select().from(siteUiContent);
  const saved = new Map(rows.map((row) => [row.key, row]));
  return DEFAULT_SITE_UI_SECTIONS
    .map((defaults) => {
      const row = saved.get(defaults.key);
      return row
        ? { key: defaults.key, title: row.title, sortOrder: row.sortOrder, items: row.items }
        : defaults;
    })
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export async function getEditableSitePage(slug: string): Promise<EditableSitePage | null> {
  const sections = await getSiteUiSections();
  for (const section of sections) {
    const item = section.items.find((entry) => entry.pageSlug === slug);
    if (item) {
      return {
        title: item.pageTitle || item.label,
        content: item.pageContent ?? '',
      };
    }
  }
  return null;
}
