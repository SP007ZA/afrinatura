import { Button, Hr, Text } from '@react-email/components';
import { EmailLayout, hr, strong, text } from './_shared';

export type EmailVerifyProps = {
  name?: string | null;
  verifyUrl: string;
  expiresAt: string;
};

const button = {
  backgroundColor: '#1f3d2b',
  color: '#ffffff',
  padding: '12px 24px',
  borderRadius: '8px',
  textDecoration: 'none',
  fontWeight: 600 as const,
  display: 'inline-block',
  margin: '16px 0',
};

export default function EmailVerify({ name, verifyUrl, expiresAt }: EmailVerifyProps) {
  return (
    <EmailLayout preview="Confirm your email address — Afrinatura" heading="Confirm your email address">
      <Text style={text}>{name ? `Hi ${name},` : 'Hi there,'}</Text>
      <Text style={text}>
        Thanks for signing up for Afrinatura. Please confirm your email address to finish
        setting up your account.
      </Text>
      <Button href={verifyUrl} style={button}>
        Verify my email
      </Button>
      <Text style={{ ...text, fontSize: '13px', color: '#666' }}>
        Or paste this link into your browser:
        <br />
        <span style={{ wordBreak: 'break-all' }}>{verifyUrl}</span>
      </Text>
      <Hr style={hr} />
      <Text style={text}>
        This link will expire on <strong style={strong}>{expiresAt}</strong>. If it expires,
        you can request a new one from your account page.
      </Text>
      <Text style={{ ...text, fontSize: '13px', color: '#666' }}>
        If you didn&apos;t create an account, you can safely ignore this email.
      </Text>
    </EmailLayout>
  );
}