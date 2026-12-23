/**
 * Item contract for goods sold by town shops.
 * Each item has a display name and an inline SVG icon.
 */
export interface ShopItem {
  id: string;
  name: string;
  price: number;
  /** Inline SVG markup representing the item. */
  svg: string;
}
