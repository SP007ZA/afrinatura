import crypto from 'crypto';

const PAYFAST_HOST = process.env.PAYFAST_MODE?.trim().toLowerCase() === 'live'
  ? 'www.payfast.co.za'
  : 'sandbox.payfast.co.za';
const PAYFAST_URL = `https://${PAYFAST_HOST}/eng/process`;

function encodePayfastValue(value: string): string {
  return encodeURIComponent(value)
    .replace(/[!'()*~]/g, (character) => `%${character.charCodeAt(0).toString(16).toUpperCase()}`)
    .replace(/%20/g, '+');
}

function payfastSignature(data: Record<string, string>): string {
  const str = Object.keys(data)
    .filter((key) => key !== 'signature' && data[key].trim() !== '')
    .map((key) => `${key}=${encodePayfastValue(data[key].trim())}`)
    .join('&');
  const passphrase = process.env.PAYFAST_PASSPHRASE?.trim();
  const withPass = passphrase
    ? `${str}&passphrase=${encodePayfastValue(passphrase)}`
    : str;
  return crypto.createHash('md5').update(withPass).digest('hex');
}

export function buildPayfastForm(input: {
  orderNumber: string; amountCents: number; itemName: string;
  nameFirst: string; nameLast: string; email: string;
}) {
  const merchantId = process.env.PAYFAST_MERCHANT_ID?.trim();
  const merchantKey = process.env.PAYFAST_MERCHANT_KEY?.trim();
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '');
  const missing = [
    !merchantId && 'PAYFAST_MERCHANT_ID',
    !merchantKey && 'PAYFAST_MERCHANT_KEY',
    !siteUrl && 'NEXT_PUBLIC_SITE_URL',
  ].filter((key): key is string => Boolean(key));
  if (missing.length) throw new Error(`Missing payment configuration: ${missing.join(', ')}`);

  const notifyUrl = process.env.PAYFAST_NOTIFY_URL?.trim()
    || `${siteUrl}/api/payfast/notify`;
  try {
    new URL(notifyUrl);
  } catch {
    throw new Error('PAYFAST_NOTIFY_URL must be an absolute URL');
  }

  const data: Record<string, string> = {
    merchant_id: merchantId!,
    merchant_key: merchantKey!,
    return_url: `${siteUrl}/checkout/success?order=${input.orderNumber}`,
    cancel_url: `${siteUrl}/checkout/cancelled?order=${input.orderNumber}`,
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