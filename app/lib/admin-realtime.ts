import { createHttpClient, type PubSubHttpClient } from '@ably/pubsub-server';

const channelName = 'admin-updates';
const orderChannelName = (orderId: string) => `order-updates:${orderId}`;
let ably: PubSubHttpClient | undefined;
let configurationWarningLogged = false;

function isConfigured() {
  return Boolean(process.env.ABLY_API_KEY);
}

export function getAblyServer() {
  const key = process.env.ABLY_API_KEY;
  if (!key) throw new Error('ABLY_API_KEY is not configured');
  if (!ably) ably = createHttpClient(key);
  return ably;
}

export async function publishAdminUpdate() {
  if (!isConfigured()) {
    if (!configurationWarningLogged) {
      console.error('Admin realtime updates are disabled: configure ABLY_API_KEY.');
      configurationWarningLogged = true;
    }
    return;
  }

  try {
    await getAblyServer().channels.get(channelName).publish('admin-updated', {});
  } catch (error) {
    console.error('Unable to publish admin realtime update', error);
  }
}

export async function publishOrderUpdate(orderId: string) {
  if (!isConfigured()) {
    if (!configurationWarningLogged) {
      console.error('Order realtime updates are disabled: configure ABLY_API_KEY.');
      configurationWarningLogged = true;
    }
    return;
  }

  try {
    await getAblyServer().channels.get(orderChannelName(orderId)).publish('order-updated', {});
  } catch (error) {
    console.error('Unable to publish customer order update', error);
  }
}

export function getOrderRealtimeChannel(orderId: string) {
  return orderChannelName(orderId);
}

export const ADMIN_REALTIME_CHANNEL = channelName;
