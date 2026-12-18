import { Text } from '@react-email/components';
import { EmailLayout, strong, text } from './_shared';
import { rands } from './_order-shared';

export type OrderAdminPaidProps = {
  orderNumber: string;
  customerName: string;
  email: string;
  totalCents: number;
  paidAt: string;
  payfastRef?: string | null;
};

export default function OrderAdminPaid(props: OrderAdminPaidProps) {
  return (
    <EmailLayout
      preview={`Payment received for ${props.orderNumber}`}
      heading={`Payment received — ${props.orderNumber}`}
    >
      <Text style={text}>
        Payment for order <strong style={strong}>{props.orderNumber}</strong> has been
        confirmed. <strong style={strong}>Ready to pack.</strong>
      </Text>
      <Text style={text}>
        <strong style={strong}>Customer:</strong> {props.customerName} ({props.email})
      </Text>
      <Text style={text}>
        <strong style={strong}>Amount:</strong> {rands(props.totalCents)}
      </Text>
      {props.payfastRef ? (
        <Text style={text}>
          <strong style={strong}>PayFast ref:</strong> {props.payfastRef}
        </Text>
      ) : null}
      <Text style={{ ...text, fontSize: '12px', color: '#8a8a8a' }}>
        Paid {props.paidAt}
      </Text>
    </EmailLayout>
  );
}