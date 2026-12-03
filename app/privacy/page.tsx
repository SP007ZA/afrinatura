import { EditablePageCopy } from '@/components/editable-page-copy';

export default function PrivacyPage() {
  return (
    <EditablePageCopy
      slug="privacy"
      fallbackTitle="Privacy policy"
      fallbackContent=""
    />
  );
}
