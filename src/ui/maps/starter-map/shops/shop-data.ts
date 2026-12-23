import type { ShopItem } from './items/item-types';
import type { Shop } from './shop-types';

const ITEMS: Record<string, ShopItem> = {
  margherita: {
    id: 'pizza_margherita',
    name: 'Margherita Pizza',
    price: 12,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M16 3 L29 27 Q16 31 3 27 Z" fill="#f4c465" stroke="#8a4b1f" stroke-width="2"/><circle cx="15" cy="14" r="2.5" fill="#d94230"/><circle cx="20" cy="21" r="2.3" fill="#d94230"/><circle cx="12" cy="22" r="2" fill="#4f8f44"/></svg>`,
  },
  pepperoni: {
    id: 'pizza_pepperoni',
    name: 'Pepperoni Slice',
    price: 5,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M16 4 L28 26 Q16 30 4 26 Z" fill="#f2b84b" stroke="#8a4b1f" stroke-width="2"/><circle cx="16" cy="13" r="2.6" fill="#c93326"/><circle cx="12" cy="20" r="2.4" fill="#c93326"/><circle cx="20" cy="21" r="2.4" fill="#c93326"/></svg>`,
  },
  classicBurger: {
    id: 'burger_classic',
    name: 'Classic Smash Burger',
    price: 10,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M5 14 Q16 4 27 14 Z" fill="#e6a656" stroke="#6d3e18" stroke-width="1.8"/><rect x="4" y="14" width="24" height="3" rx="1.5" fill="#5da649"/><rect x="4" y="17" width="24" height="4" rx="1.5" fill="#6e3820"/><rect x="5" y="21" width="22" height="5" rx="2" fill="#e6a656" stroke="#6d3e18" stroke-width="1.8"/></svg>`,
  },
  fries: {
    id: 'burger_fries',
    name: 'Crispy Fries',
    price: 4,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect x="9" y="5" width="3" height="12" fill="#f7cf52"/><rect x="14" y="4" width="3" height="13" fill="#f7cf52"/><rect x="19" y="6" width="3" height="11" fill="#f7cf52"/><path d="M7 14 L25 14 L23 28 L9 28 Z" fill="#d63a2f" stroke="#7d1f18" stroke-width="1.6"/></svg>`,
  },
  espresso: {
    id: 'coffee_espresso',
    name: 'Double Espresso',
    price: 3.5,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M7 11 H22 V22 A6 6 0 0 1 16 28 H13 A6 6 0 0 1 7 22 Z" fill="#f7f1e3" stroke="#5c4230" stroke-width="1.8"/><path d="M22 13 H25 A3 3 0 0 1 25 19 H22" fill="none" stroke="#5c4230" stroke-width="1.8"/><rect x="9" y="11" width="11" height="3" fill="#59331d"/></svg>`,
  },
  croissant: {
    id: 'bakery_croissant',
    name: 'Butter Croissant',
    price: 4,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M4 20 Q16 7 28 20 Q22 25 16 22 Q10 25 4 20 Z" fill="#dfa04b" stroke="#7d4a16" stroke-width="1.8"/></svg>`,
  },
  sushiBox: {
    id: 'sushi_box',
    name: 'Salmon Nigiri Box',
    price: 14,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="9" width="24" height="15" rx="3" fill="#2c333b"/><rect x="7" y="13" width="8" height="7" rx="2" fill="#f5efe6"/><rect x="7" y="11" width="8" height="4" rx="2" fill="#f27d52"/><rect x="17" y="13" width="8" height="7" rx="2" fill="#f5efe6"/><rect x="17" y="11" width="8" height="4" rx="2" fill="#f27d52"/></svg>`,
  },
  taco: {
    id: 'taco_beef',
    name: 'Street Taco',
    price: 6,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M4 22 A12 12 0 0 1 28 22 Z" fill="#f0c35b" stroke="#8c621c" stroke-width="1.8"/><circle cx="12" cy="18" r="2.2" fill="#4f9644"/><circle cx="18" cy="17" r="2.2" fill="#d64231"/></svg>`,
  },
  gelato: {
    id: 'gelato_cone',
    name: 'Pistachio Gelato',
    price: 4.5,
    svg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><circle cx="16" cy="11" r="6" fill="#9ed47b" stroke="#476e2f" stroke-width="1.5"/><path d="M11 15 L21 15 L16 29 Z" fill="#deb06b" stroke="#825b24" stroke-width="1.6"/></svg>`,
  },
};

/**
 * All food & drink shops across the town.
 * Coordinates `(x, z)` match the exact building positions in `data.ts`.
 */
export const SHOPS: Shop[] = [
  {
    id: 'shop_pizza_bella',
    name: 'Pizzeria Bella Napoli',
    category: 'pizza',
    buildingId: 'b_shop_pizza',
    x: -10.5,
    z: 31,
    logoSvg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M16 3 L29 27 Q16 31 3 27 Z" fill="#f4c465" stroke="#8a4b1f" stroke-width="2.2"/><circle cx="15" cy="14" r="2.6" fill="#d94230"/><circle cx="20" cy="21" r="2.4" fill="#d94230"/><circle cx="12" cy="22" r="2.1" fill="#4f8f44"/></svg>`,
    itemsSold: [ITEMS.margherita, ITEMS.pepperoni],
  },
  {
    id: 'shop_burger_dock',
    name: 'Grill & Burger Co.',
    category: 'burger',
    buildingId: 'b_shop_burger',
    x: 10.5,
    z: 31,
    logoSvg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M5 14 Q16 4 27 14 Z" fill="#e6a656" stroke="#6d3e18" stroke-width="2"/><rect x="4" y="14" width="24" height="3.2" rx="1.5" fill="#5da649"/><rect x="4" y="17" width="24" height="4.2" rx="1.5" fill="#6e3820"/><rect x="5" y="21" width="22" height="5" rx="2" fill="#e6a656" stroke="#6d3e18" stroke-width="2"/></svg>`,
    itemsSold: [ITEMS.classicBurger, ITEMS.fries],
  },
  {
    id: 'shop_espresso_corner',
    name: 'Soleil Espresso Bar',
    category: 'coffee',
    buildingId: 'b_shop_coffee',
    x: -10.5,
    z: 57,
    logoSvg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M7 11 H22 V22 A6 6 0 0 1 16 28 H13 A6 6 0 0 1 7 22 Z" fill="#f7f1e3" stroke="#5c4230" stroke-width="2"/><path d="M22 13 H25 A3 3 0 0 1 25 19 H22" fill="none" stroke="#5c4230" stroke-width="2"/><rect x="9" y="11" width="11" height="3" fill="#59331d"/></svg>`,
    itemsSold: [ITEMS.espresso, ITEMS.croissant],
  },
  {
    id: 'shop_sakura_sushi',
    name: 'Sakura Bento & Sushi',
    category: 'sushi',
    buildingId: 'b_shop_sushi',
    x: 10.5,
    z: 57,
    logoSvg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="9" width="24" height="15" rx="3" fill="#2c333b" stroke="#ffffff" stroke-width="1.4"/><rect x="7" y="13" width="8" height="7" rx="2" fill="#f5efe6"/><rect x="7" y="11" width="8" height="4" rx="2" fill="#f27d52"/><rect x="17" y="13" width="8" height="7" rx="2" fill="#f5efe6"/><rect x="17" y="11" width="8" height="4" rx="2" fill="#f27d52"/></svg>`,
    itemsSold: [ITEMS.sushiBox],
  },
  {
    id: 'shop_taco_plaza',
    name: 'El Camino Tacos',
    category: 'taco',
    buildingId: 'b_shop_taco',
    x: -34,
    z: 14,
    logoSvg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><path d="M4 22 A12 12 0 0 1 28 22 Z" fill="#f0c35b" stroke="#8c621c" stroke-width="2"/><circle cx="12" cy="18" r="2.4" fill="#4f9644"/><circle cx="18" cy="17" r="2.4" fill="#d64231"/></svg>`,
    itemsSold: [ITEMS.taco],
  },
  {
    id: 'shop_gelato_park',
    name: 'Gelateria Verde',
    category: 'gelato',
    buildingId: 'b_shop_gelato',
    x: 32,
    z: 14,
    logoSvg: `<svg viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg"><circle cx="16" cy="11" r="6.5" fill="#9ed47b" stroke="#476e2f" stroke-width="1.8"/><path d="M10.5 15 L21.5 15 L16 29 Z" fill="#deb06b" stroke="#825b24" stroke-width="1.8"/></svg>`,
    itemsSold: [ITEMS.gelato],
  },
];
