import { Column, Hr, Row, Section, Text } from '@react-email/components';
import { hr, strong, text } from './_shared';

export type OrderItemRow = {
  productName: string;
  variantName?: string | null;
  qty: number;
  unitPriceCents: number;
  lineTotalCents: number;
};

export type OrderAddress = {
  line1?: string | null;
  line2?: string | null;
  suburb?: string | null;
  city?: string | null;
  province?: string | null;
  postalCode?: string | null;
  shippingVendorName?: string | null;
};

export function rands(cents: number) {
  return `R${(cents / 100).toFixed(2)}`;
}

export function OrderItemsSection({ items }: { items: OrderItemRow[] }) {
  return (
    <Section>
      {items.map((item, idx) => (
        <Row key={idx} style={{ borderBottom: '1px solid #eee' }}>
          <Column style={{ padding: '8px 0' }}>
            <Text style={{ ...text, margin: 0, fontWeight: 600 }}>
              {item.productName}
            </Text>
            {item.variantName ? (
              <Text style={{ ...text, margin: 0, fontSize: '13px', color: '#666' }}>
                {item.variantName}
              </Text>
            ) : null}
            <Text style={{ ...text, margin: 0, fontSize: '13px', color: '#666' }}>
              {item.qty} × {rands(item.unitPriceCents)}
            </Text>
          </Column>
          <Column align="right" style={{ padding: '8px 0', verticalAlign: 'top' }}>
            <Text style={{ ...text, margin: 0, fontWeight: 600 }}>
              {rands(item.lineTotalCents)}
            </Text>
          </Column>
        </Row>
      ))}
    </Section>
  );
}

export function OrderTotals({
  subtotalCents, shippingCents, totalCents,
}: {
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}) {
  return (
    <Section style={{ marginTop: '8px' }}>
      <Row>
        <Column><Text style={{ ...text, margin: '4px 0', color: '#666' }}>Subtotal</Text></Column>
        <Column align="right"><Text style={{ ...text, margin: '4px 0' }}>{rands(subtotalCents)}</Text></Column>
      </Row>
      <Row>
        <Column><Text style={{ ...text, margin: '4px 0', color: '#666' }}>Shipping</Text></Column>
        <Column align="right"><Text style={{ ...text, margin: '4px 0' }}>{rands(shippingCents)}</Text></Column>
      </Row>
      <Hr style={hr} />
      <Row>
        <Column><Text style={{ ...text, margin: '4px 0', fontWeight: 700 }}>Total</Text></Column>
        <Column align="right"><Text style={{ ...text, margin: '4px 0', fontWeight: 700 }}>{rands(totalCents)}</Text></Column>
      </Row>
    </Section>
  );
}

export function OrderAddressBlock({ address }: { address: OrderAddress }) {
  const lines = [
    address.line1,
    address.line2,
    [address.suburb, address.city].filter(Boolean).join(', '),
    [address.province, address.postalCode].filter(Boolean).join(' '),
  ].filter(Boolean) as string[];

  return (
    <Section>
      <Text style={{ ...text, margin: '0 0 6px', fontWeight: 600, color: '#1f3d2b' }}>
        Shipping address
      </Text>
      {lines.map((line, idx) => (
        <Text key={idx} style={{ ...text, margin: 0 }}>{line}</Text>
      ))}
      {address.shippingVendorName ? (
        <Text style={{ ...text, margin: '8px 0 0', fontSize: '13px', color: '#666' }}>
          Courier: {address.shippingVendorName}
        </Text>
      ) : null}
    </Section>
  );
}