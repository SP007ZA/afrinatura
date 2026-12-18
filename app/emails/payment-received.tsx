import { Text } from '@react-email/components';
import { EmailLayout, strong, text } from './_shared';

export type PaymentReceivedProps = { orderNumber: string; customerName?: string };

export default function PaymentReceived({ orderNumber, customerName }: PaymentReceivedProps) {
  return (
    <EmailLayout preview={`Payment confirmed for ${orderNumber}`} heading="Payment confirmed">
      <Text style={text}>{customerName ? `Hi ${customerName},` : 'Hi there,'}</Text>
      <Text style={text}>
        We&apos;ve received your payment for order <strong style={strong}>{orderNumber}</strong>.
      </Text>
      <Text style={text}>
        We&apos;re packing it now and will send your courier tracking details as soon as it ships.
      </Text>
    </EmailLayout>
  );
}