export type SiteUiSectionKey = 'our-story' | 'explore' | 'customer-care';

export type SiteUiItem = {
  id: string;
  label: string;
  href: string;
  pageSlug: string | null;
  pageTitle: string | null;
  pageContent: string | null;
  sortOrder: number;
  visible: boolean;
};

export type SiteUiSection = {
  key: SiteUiSectionKey;
  title: string;
  sortOrder: number;
  items: SiteUiItem[];
};

export type EditableSitePage = {
  title: string;
  content: string;
};
