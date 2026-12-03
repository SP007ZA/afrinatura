import { UiContentEditor } from '@/components/admin/ui-content-editor';
import { getSiteUiSections } from '@/lib/site-ui-content';
import { requirePagePermission } from '@/lib/rbac';

export const dynamic = 'force-dynamic';

export default async function UiEditorPage() {
  await requirePagePermission('content.read');
  const sections = await getSiteUiSections();
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-wide text-stone-500">Site content</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">UI editor</h1>
      </div>
      <UiContentEditor initial={sections} />
    </div>
  );
}
