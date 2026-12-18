import { Text } from '@react-email/components';
import type { OrderStatus } from '@/lib/order-status';
import { EmailLayout, strong, text } from './_shared';

export type OrderStatusUpdateProps = {
  orderNumber: string;
  status: OrderStatus;
  courierTracking?: string | null;
  customerName?: string;
};

export default function OrderStatusUpdate({
  orderNumber, status, courierTracking, customerName,
}: OrderStatusUpdateProps) {
  return (
    <EmailLayout
      preview={`Order ${orderNumber} is now ${status}`}
      heading="Your order status has changed"
    >
      <Text style={text}>{customerName ? `Hi ${customerName},` : 'Hi there,'}</Text>
      <Text style={text}>
        Order <strong style={strong}>{orderNumber}</strong> is now{' '}
        <strong style={strong}>{status}</strong>.
      </Text>
      {courierTracking ? (
        <Text style={text}>
          Courier tracking number: <strong style={strong}>{courierTracking}</strong>
        </Text>
      ) : null}
    </EmailLayout>
  );
}