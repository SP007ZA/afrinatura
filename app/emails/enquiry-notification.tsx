import { Hr, Text } from '@react-email/components';
import { EmailLayout, hr, strong, text } from './_shared';

export type EnquiryNotificationProps = {
  name: string;
  email: string;
  phone?: string | null;
  subject?: string | null;
  message: string;
  submittedAt?: string;
};

export default function EnquiryNotification({
  name, email, phone, subject, message, submittedAt,
}: EnquiryNotificationProps) {
  return (
    <EmailLayout preview={`New enquiry from ${name}`} heading="New enquiry">
      <Text style={text}>
        <strong style={strong}>From:</strong> {name} ({email})
      </Text>
      {phone ? (
        <Text style={text}>
          <strong style={strong}>Phone:</strong> {phone}
        </Text>
      ) : null}
      {subject ? (
        <Text style={text}>
          <strong style={strong}>Subject:</strong> {subject}
        </Text>
      ) : null}
      <Hr style={hr} />
      <Text style={text}>
        <strong style={strong}>Message:</strong>
      </Text>
      <Text style={{ ...text, whiteSpace: 'pre-line' }}>{message}</Text>
      {submittedAt ? (
        <Text style={{ ...text, color: '#8a8a8a', fontSize: '12px' }}>
          Submitted {submittedAt}
        </Text>
      ) : null}
    </EmailLayout>
  );
}