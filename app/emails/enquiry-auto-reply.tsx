import { Text } from '@react-email/components';
import { EmailLayout, strong, text } from './_shared';

export type EnquiryAutoReplyProps = {
  name: string;
  subject?: string | null;
  message: string;
};

export default function EnquiryAutoReply({
  name, subject, message,
}: EnquiryAutoReplyProps) {
  return (
    <EmailLayout
      preview="Thanks for getting in touch — Afrinatura"
      heading="Thanks for getting in touch"
    >
      <Text style={text}>Hi {name},</Text>
      <Text style={text}>
        We&apos;ve received your message and our team will get back to you
        shortly — usually within one business day.
      </Text>
      <Text style={text}>
        <strong style={strong}>Here&apos;s a copy of what you sent us:</strong>
      </Text>
      {subject ? (
        <Text style={text}>
          <strong style={strong}>Subject:</strong> {subject}
        </Text>
      ) : null}
      <Text style={{ ...text, whiteSpace: 'pre-line' }}>{message}</Text>
      <Text style={text}>
        If you need to add anything, just reply to this email and it&apos;ll
        come straight to our inbox.
      </Text>
      <Text style={text}>
        Kind regards,
        <br />
        The Afrinatura team
      </Text>
    </EmailLayout>
  );
}