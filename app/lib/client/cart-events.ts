export const CART_UPDATED_EVENT = 'afrinatura:cart-updated';

export function notifyCartUpdated() {
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}
