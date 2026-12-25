import { getHouses, getStores } from '../map/location.data';
import { shops } from '../map/shops';
import type { Delivery } from './deliveryTypes';

/**
 * THE RANDOM DELIVERIES
 * Each call makes a new order: a random item, from a random store, to a random house.
 */
const pickRandom = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export function createDelivery(): Delivery {
  const shop = pickRandom(shops); // shops.ts knows what the store sells...
  const storeLocation = getStores().find((store) => store.id === shop.id)!; // ...and location.data.ts knows its door

  return {
    storeName: shop.name,
    storeLocation,
    item: pickRandom(shop.items),
    houseLocation: pickRandom(getHouses()),
  };
}
