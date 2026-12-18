import { Hr, Text } from '@react-email/components';
import { EmailLayout, hr, strong, text } from './_shared';
import {
  OrderAddressBlock,
  OrderItemsSection,
  OrderTotals,
  type OrderAddress,
  type OrderItemRow,
} from './_order-shared';

export type OrderAdminNewProps = {
  orderNumber: string;
  customerName: string;
  email: string;
  phone?: string | null;
  items: OrderItemRow[];
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  shippingAddress: OrderAddress;
  notes?: string | null;
  placedAt: string;
};

export default function OrderAdminNew(props: OrderAdminNewProps) {
  return (
    <EmailLayout
      preview={`New order ${props.orderNumber} — awaiting payment`}
      heading={`New order ${props.orderNumber}`}
    >
      <Text style={text}>
        A new order has been placed and is <strong style={strong}>awaiting payment</strong>.
      </Text>
      <Hr style={hr} />

      <Text style={{ ...text, margin: '0 0 4px' }}>
        <strong style={strong}>Customer:</strong> {props.customerName}
      </Text>
      <Text style={{ ...text, margin: '0 0 4px' }}>
        <strong style={strong}>Email:</strong> {props.email}
      </Text>
      {props.phone ? (
        <Text style={{ ...text, margin: '0 0 4px' }}>
          <strong style={strong}>Phone:</strong> {props.phone}
        </Text>
      ) : null}

      <Hr style={hr} />
      <Text style={{ ...text, margin: '0 0 8px', fontWeight: 600, color: '#1f3d2b' }}>
        Items
      </Text>
      <OrderItemsSection items={props.items} />
      <OrderTotals
        subtotalCents={props.subtotalCents}
        shippingCents={props.shippingCents}
        totalCents={props.totalCents}
      />

      <Hr style={hr} />
      <OrderAddressBlock address={props.shippingAddress} />

      {props.notes ? (
        <>
          <Hr style={hr} />
          <Text style={{ ...text, margin: '0 0 4px', fontWeight: 600, color: '#1f3d2b' }}>
            Customer notes
          </Text>
          <Text style={{ ...text, whiteSpace: 'pre-line' }}>{props.notes}</Text>
        </>
      ) : null}

      <Text style={{ ...text, margin: '16px 0 0', fontSize: '12px', color: '#8a8a8a' }}>
        Placed {props.placedAt}
      </Text>
    </EmailLayout>
  );
}