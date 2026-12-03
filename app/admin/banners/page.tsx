import { HeroBannerEditor } from '@/components/admin/hero-banner-editor';
import { getHeroBanners } from '@/lib/queries/hero-banners';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function AdminBannersPage() {
  await requirePagePermission('content.read');
  const banners = await getHeroBanners();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Homepage banners</h1>
        <p className="mt-1 text-sm text-stone-600">
          Upload wide images and add the copy and links for each homepage slide. Slides display in the order shown here.
        </p>
      </div>
      <HeroBannerEditor initial={banners} />
    </div>
  );
}
