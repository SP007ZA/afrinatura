import { EditablePageCopy } from '@/components/editable-page-copy';

export default function CookiesPage() {
  return (
    <EditablePageCopy
      slug="cookies"
      fallbackTitle="Cookie policy"
      fallbackContent=""
    />
  );
}
