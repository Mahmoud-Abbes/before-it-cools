import type { Delivery, DeliveryState } from '../deliveries/deliveryTypes';

/**
 * THE DELIVERY STATS HUD
 * What the player must do now (top left).
 * The box is plain HTML in index.html. This file only changes its text.
 */
const box = document.querySelector<HTMLElement>('#delivery-stats')!;

export function showDelivery({ item, storeName }: Delivery, state: DeliveryState): void {
  box.textContent = state === 'not_picked' ? `Pick up ${item.name} from ${storeName}` : 'Deliver order to customer';
  box.hidden = false;
}

/** Between two deliveries there is nothing to do, so the box disappears. */
export function hideDelivery(): void {
  box.hidden = true;
}
