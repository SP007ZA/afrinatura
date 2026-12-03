import crypto from 'crypto';

const PAYFAST_HOST = process.env.PAYFAST_MODE === 'live'
  ? 'www.payfast.co.za'
  : 'sandbox.payfast.co.za';
const PAYFAST_URL = `https://${PAYFAST_HOST}/eng/process`;

function payfastSignature(data: Record<string, string>): string {
  const str = Object.keys(data).sort()
    .filter((k) => k !== 'signature' && data[k] !== '')
    .map((k) => `${k}=${encodeURIComponent(data[k]).replace(/%20/g, '+')}`)
    .join('&');
  const withPass = process.env.PAYFAST_PASSPHRASE
    ? `${str}&passphrase=${encodeURIComponent(process.env.PAYFAST_PASSPHRASE).replace(/%20/g, '+')}`
    : str;
  return crypto.createHash('md5').update(withPass).digest('hex');
}

export function buildPayfastForm(input: {
  orderNumber: string; amountCents: number; itemName: string;
  nameFirst: string; nameLast: string; email: string;
}) {
  const missing = [
    !process.env.PAYFAST_MERCHANT_ID && 'PAYFAST_MERCHANT_ID',
    !process.env.PAYFAST_MERCHANT_KEY && 'PAYFAST_MERCHANT_KEY',
    !process.env.NEXT_PUBLIC_SITE_URL && 'NEXT_PUBLIC_SITE_URL',
  ].filter((key): key is string => Boolean(key));
  if (missing.length) throw new Error(`Missing payment configuration: ${missing.join(', ')}`);

  const notifyUrl = process.env.PAYFAST_NOTIFY_URL
    ?? `${process.env.NEXT_PUBLIC_SITE_URL}/api/payfast/notify`;
  try {
    new URL(notifyUrl);
  } catch {
    throw new Error('PAYFAST_NOTIFY_URL must be an absolute URL');
  }

  const data: Record<string, string> = {
    merchant_id: process.env.PAYFAST_MERCHANT_ID!,
    merchant_key: process.env.PAYFAST_MERCHANT_KEY!,
    return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout/success?order=${input.orderNumber}`,
    cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/checkout/cancelled?order=${input.orderNumber}`,
    notify_url: notifyUrl,
    name_first: input.nameFirst,
    name_last: input.nameLast,
    email_address: input.email,
    m_payment_id: input.orderNumber,
    amount: (input.amountCents / 100).toFixed(2),
    item_name: input.itemName,
  };
  return { url: PAYFAST_URL, fields: { ...data, signature: payfastSignature(data) } };
}

export async function verifyPayfastITN(data: Record<string, string>): Promise<boolean> {
  const signature = data.signature ?? '';
  if (!/^[a-f\d]{32}$/i.test(signature)) return false;

  const expected = Buffer.from(payfastSignature(data), 'hex');
  const received = Buffer.from(signature, 'hex');
  if (!crypto.timingSafeEqual(received, expected)) return false;

  const response = await fetch(`https://${PAYFAST_HOST}/eng/query/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(data),
    cache: 'no-store',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    throw new Error(`PayFast ITN validation returned HTTP ${response.status}`);
  }
  return (await response.text()).trim() === 'VALID';
}