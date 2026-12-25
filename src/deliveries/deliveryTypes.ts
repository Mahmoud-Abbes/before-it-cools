import type { HouseLocation, StoreLocation } from '../map/location.data';
import type { ShopItem } from '../map/shops';

/**
 * THE TYPES OF THE DELIVERIES
 * This file only describes the data. The deliveries are made in createDelivery.ts.
 */

/** One order: take this item from this store, and bring it to this house. */
export interface Delivery {
  storeName: string;
  /** The door of the store: x and z, and the road node in front of it. */
  storeLocation: StoreLocation;
  item: ShopItem;
  /** The door of the house: x and z, and the road node in front of it. */
  houseLocation: HouseLocation;
}

/** not_picked: the item is still at the store. picked: the player has it, and goes to the house. */
export type DeliveryState = 'not_picked' | 'picked';
