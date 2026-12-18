import { Button, Column, Hr, Link, Row, Section, Text } from '@react-email/components';
import { EmailLayout, hr, strong, text } from './_shared';

export type ReviewRequestProps = {
  name: string;
  orderNumber: string;
  reviewUrl: string;
  items: { productName: string; variantName?: string | null }[];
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

export default function ReviewRequest(props: ReviewRequestProps) {
  return (
    <EmailLayout
      preview={`How was your order ${props.orderNumber}?`}
      heading="We'd love your feedback"
    >
      <Text style={text}>Hi {props.name},</Text>
      <Text style={text}>
        Thank you for your recent order <strong style={strong}>{props.orderNumber}</strong>.
        We hope you&apos;re enjoying your products.
      </Text>

      <Text style={{ ...text, marginTop: '16px', fontWeight: 600 }}>
        Items in your order:
      </Text>
      {props.items.map((it, idx) => (
        <Text key={idx} style={{ ...text, margin: '4px 0', color: '#555' }}>
          • {it.productName}
          {it.variantName ? ` (${it.variantName})` : ''}
        </Text>
      ))}

      <Hr style={hr} />

      <Text style={{ ...text, fontWeight: 600, marginBottom: '8px' }}>
        Tap a star to rate your experience:
      </Text>
      <Section style={{ margin: '12px 0' }}>
        <Row>
          {[1, 2, 3, 4, 5].map((n) => (
            <Column key={n} align="center">
              <Link
                href={`${props.reviewUrl}?rating=${n}`}
                style={{
                  display: 'inline-block',
                  padding: '10px 12px',
                  fontSize: '26px',
                  color: '#f0a500',
                  textDecoration: 'none',
                  fontWeight: 700,
                  lineHeight: 1,
                }}
              >
                {n}★
              </Link>
            </Column>
          ))}
        </Row>
      </Section>

      <Text style={text}>
        Prefer to write something? Click below to open the review form and add a title and
        comment for each product.
      </Text>
      <Button href={props.reviewUrl} style={button}>
        Leave a detailed review
      </Button>

      <Hr style={hr} />
      <Text style={{ ...text, fontSize: '12px', color: '#8a8a8a' }}>
        Reviews are moderated for quality and usually appear within 1–2 business days.
      </Text>
    </EmailLayout>
  );
}