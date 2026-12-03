import { EditablePageCopy } from '@/components/editable-page-copy';

export default function TermsPage() {
  return (
    <EditablePageCopy
      slug="terms"
      fallbackTitle="Terms & conditions"
      fallbackContent=""
    />
  );
}
