import type { ShopItem } from './items/item-types';

export type ShopCategory =
  | 'pizza'
  | 'burger'
  | 'coffee'
  | 'bakery'
  | 'sushi'
  | 'taco'
  | 'gelato';

/** A shop in town and the list of items it sells. */
export interface Shop {
  id: string;
  name: string;
  category: ShopCategory;
  buildingId: string;
  x: number;
  z: number;
  /** Inline SVG blip icon displayed on the minimap & world map. */
  logoSvg: string;
  itemsSold: ShopItem[];
}
