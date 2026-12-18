import {
  Body, Container, Head, Heading, Hr, Html, Preview, Text,
} from '@react-email/components';
import type { ReactNode } from 'react';

export const main = {
  backgroundColor: '#f6f5f1',
  fontFamily: 'Helvetica, Arial, sans-serif',
  margin: 0,
  padding: 0,
};
export const container = {
  backgroundColor: '#ffffff',
  margin: '0 auto',
  padding: '32px',
  maxWidth: '600px',
  borderRadius: '12px',
};
export const h1 = {
  color: '#1f3d2b',
  fontSize: '22px',
  fontWeight: 700,
  margin: '0 0 16px',
  fontFamily: 'Georgia, serif',
};
export const text = { color: '#333333', fontSize: '15px', lineHeight: '24px', margin: '0 0 12px' };
export const hr = { borderColor: '#e5e5e5', margin: '20px 0' };
export const footer = { color: '#8a8a8a', fontSize: '12px', margin: '16px 0 0' };
export const strong = { color: '#1f3d2b' };

export function EmailLayout({
  preview, heading, children,
}: { preview: string; heading: string; children: ReactNode }) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Heading style={h1}>{heading}</Heading>
          {children}
          <Hr style={hr} />
          <Text style={footer}>
            Afrinatura (Pty) Ltd · info@afrinatura.co.za · +27 83 498 5907
          </Text>
        </Container>
      </Body>
    </Html>
  );
}