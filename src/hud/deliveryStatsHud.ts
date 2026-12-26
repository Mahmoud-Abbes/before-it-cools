import type { Delivery, DeliveryState } from '../deliveries/deliveryTypes';

/**
 * THE DELIVERY STATS HUD
 * What the player must do now (top left).
 * The box is plain HTML in index.html. This file only changes its text.
 */
const box = document.querySelector<HTMLElement>('#delivery-stats')!;
let countdown = 0; // the timer that changes the seconds

export function showDelivery({ item, storeName }: Delivery, state: DeliveryState): void {
  clearInterval(countdown);
  box.textContent = state === 'not_picked' ? `Pick up ${item.name} from ${storeName}` : 'Deliver order to customer';
  box.classList.remove('waiting');
  box.hidden = false;
}

/** Between two deliveries there is nothing to do: the box turns purple (style.css) and counts down. */
export function showWaiting(seconds: number): void {
  const end = performance.now() + seconds * 1000;
  const showSeconds = () => {
    const left = Math.max(0, Math.ceil((end - performance.now()) / 1000));
    box.textContent = `Wait for the next delivery (next delivery in ${left} ${left === 1 ? 'second' : 'seconds'})`;
  };
  showSeconds();
  clearInterval(countdown);
  countdown = window.setInterval(showSeconds, 200);
  box.classList.add('waiting');
}
