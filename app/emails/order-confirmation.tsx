import { Hr, Text } from '@react-email/components';
import { EmailLayout, hr, strong, text } from './_shared';
import {
  OrderAddressBlock,
  OrderItemsSection,
  OrderTotals,
  type OrderAddress,
  type OrderItemRow,
} from './_order-shared';

export type OrderConfirmationProps = {
  orderNumber: string;
  customerName?: string;
  items: OrderItemRow[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  shippingAddress: OrderAddress;
  placedAt: string;
};

export default function OrderConfirmation(props: OrderConfirmationProps) {
  return (
    <EmailLayout
      preview={`Order ${props.orderNumber} received — awaiting payment`}
      heading="Thank you for your order"
    >
      <Text style={text}>
        {props.customerName ? `Hi ${props.customerName},` : 'Hi there,'}
      </Text>
      <Text style={text}>
        We&apos;ve received order <strong style={strong}>{props.orderNumber}</strong>.
        It&apos;s awaiting payment confirmation.
      </Text>

      <Hr style={hr} />
      <Text style={{ ...text, margin: '0 0 8px', fontWeight: 600, color: '#1f3d2b' }}>
        Order summary
      </Text>
      <OrderItemsSection items={props.items} />
      <OrderTotals
        subtotalCents={props.subtotalCents}
        shippingCents={props.shippingCents}
        totalCents={props.totalCents}
      />

      <Hr style={hr} />
      <OrderAddressBlock address={props.shippingAddress} />

      <Text style={{ ...text, margin: '16px 0 0' }}>
        Once your payment is confirmed we&apos;ll send you a separate email and
        start packing your order.
      </Text>
      <Text style={{ ...text, margin: '16px 0 0', fontSize: '12px', color: '#8a8a8a' }}>
        Placed {props.placedAt} · Reference {props.orderNumber}
      </Text>
    </EmailLayout>
  );
}