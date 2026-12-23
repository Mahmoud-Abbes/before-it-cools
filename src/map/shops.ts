import { findTile, type Tile } from './layout';

/** Something a shop sells. */
export interface ShopItem {
  id: string;
  name: string;
  emoji: string;
  price: number;
}

/** How a shop looks in 3D. The buildings are made in shop-buildings.ts and the signs in signs.ts. */
export interface ShopLook {
  building: 'townhouse' | 'cottage' | 'diner' | 'japanese' | 'truck' | 'stand';
  wall: string;
  trim: string;
  /** The two colors of the striped awning. */
  awning: [string, string];
  /** The big neon sign: color of the icon, then color of the name. */
  neon: [string, string];
  /** The sign that hangs above the sidewalk. A "blade" is a tall neon sign. */
  sign: { shape: 'square' | 'round' | 'blade'; background: string; ink: string; text: string };
  /** The line drawing on the signs (see ICONS in signs.ts). */
  icon: string;
  /** A giant version of the food on the roof. */
  roofFood?: 'pizza' | 'burger' | 'donut' | 'gelato' | 'coffee' | 'chicken';
}

export interface Shop {
  id: string;
  name: string;
  /** Short name, for the signs. */
  shortName: string;
  /** Shown on the minimap. */
  emoji: string;
  /** Where the shop is. The letter matches the one in the city plan (layout.ts). */
  tile: Tile;
  look: ShopLook;
  items: ShopItem[];
}

export const shops: Shop[] = [
  {
    id: 'shop_pizza_bella',
    name: 'Pizzeria Bella Napoli',
    shortName: 'Bella Napoli',
    emoji: '🍕',
    tile: findTile('P'),
    look: {
      building: 'townhouse', wall: '#c4643c', trim: '#f3e3c3', awning: ['#2f8f4e', '#fff6e6'],
      neon: ['#ffb02e', '#ff3b30'], icon: 'pizza', roofFood: 'pizza',
      sign: { shape: 'round', background: '#1f5c37', ink: '#fff1d0', text: 'PIZZERIA' },
    },
    items: [
      { id: 'pizza_margherita', name: 'Margherita Pizza', emoji: '🍕', price: 12 },
      { id: 'pizza_pepperoni', name: 'Pepperoni Slice', emoji: '🍕', price: 5 },
    ],
  },
  {
    id: 'shop_burger_dock',
    name: 'Grill & Burger Co.',
    shortName: 'Burger Co.',
    emoji: '🍔',
    tile: findTile('B'),
    look: {
      building: 'diner', wall: '#e9eef0', trim: '#d8322f', awning: ['#d8322f', '#ffffff'],
      neon: ['#ffc93c', '#ff2d55'], icon: 'burger', roofFood: 'burger',
      sign: { shape: 'blade', background: '#b3211f', ink: '#ffe27a', text: 'DINER' },
    },
    items: [
      { id: 'burger_classic', name: 'Classic Smash Burger', emoji: '🍔', price: 10 },
      { id: 'burger_fries', name: 'Crispy Fries', emoji: '🍟', price: 4 },
    ],
  },
  {
    id: 'shop_espresso_corner',
    name: 'Soleil Espresso Bar',
    shortName: 'Soleil',
    emoji: '☕',
    tile: findTile('C'),
    look: {
      building: 'townhouse', wall: '#a8563a', trim: '#26262b', awning: ['#26262b', '#efe6d6'],
      neon: ['#ffd9a0', '#ffffff'], icon: 'coffee', roofFood: 'coffee',
      sign: { shape: 'square', background: '#17171b', ink: '#ffffff', text: 'COFFEE' },
    },
    items: [
      { id: 'coffee_espresso', name: 'Double Espresso', emoji: '☕', price: 3.5 },
      { id: 'bakery_croissant', name: 'Butter Croissant', emoji: '🥐', price: 4 },
    ],
  },
  {
    id: 'shop_sakura_sushi',
    name: 'Sakura Bento & Sushi',
    shortName: 'Sakura',
    emoji: '🍣',
    tile: findTile('S'),
    look: {
      building: 'japanese', wall: '#f2e8d5', trim: '#4b2e22', awning: ['#27406b', '#f2e8d5'],
      neon: ['#ff8a5c', '#ff6fa8'], icon: 'sushi',
      sign: { shape: 'square', background: '#7a1f2b', ink: '#fff3e2', text: '寿司 SUSHI' },
    },
    items: [{ id: 'sushi_box', name: 'Salmon Nigiri Box', emoji: '🍣', price: 14 }],
  },
  {
    id: 'shop_ramen_kumo',
    name: 'Kumo Ramen House',
    shortName: 'Kumo Ramen',
    emoji: '🍜',
    tile: findTile('R'),
    look: {
      building: 'japanese', wall: '#5a3527', trim: '#2b1a15', awning: ['#b3261e', '#f7ead2'],
      neon: ['#ffd23f', '#ff4b3e'], icon: 'ramen',
      sign: { shape: 'blade', background: '#1b1420', ink: '#ff4b3e', text: 'ラーメン' },
    },
    items: [{ id: 'ramen_miso', name: 'Miso Ramen', emoji: '🍜', price: 13 }],
  },
  {
    id: 'shop_taco_plaza',
    name: 'El Camino Tacos',
    shortName: 'El Camino',
    emoji: '🌮',
    tile: findTile('T'),
    look: {
      building: 'truck', wall: '#1fa3a0', trim: '#ffcf4a', awning: ['#ff6b4a', '#fff3d6'],
      neon: ['#ffd23f', '#3dffb5'], icon: 'taco',
      sign: { shape: 'round', background: '#e2502f', ink: '#fff3d6', text: 'TACOS' },
    },
    items: [{ id: 'taco_beef', name: 'Street Taco', emoji: '🌮', price: 6 }],
  },
  {
    id: 'shop_gelato_park',
    name: 'Gelateria Verde',
    shortName: 'Verde',
    emoji: '🍦',
    tile: findTile('G'),
    look: {
      building: 'townhouse', wall: '#a9dcc3', trim: '#ffffff', awning: ['#f59bb6', '#ffffff'],
      neon: ['#ff8fc0', '#4dffa6'], icon: 'gelato', roofFood: 'gelato',
      sign: { shape: 'round', background: '#f59bb6', ink: '#ffffff', text: 'GELATO' },
    },
    items: [{ id: 'gelato_cone', name: 'Pistachio Gelato', emoji: '🍦', price: 4.5 }],
  },
  {
    id: 'shop_donut_stop',
    name: 'The Donut Stop',
    shortName: 'Donut Stop',
    emoji: '🍩',
    tile: findTile('D'),
    look: {
      building: 'diner', wall: '#ffd9e6', trim: '#ec5f97', awning: ['#ec5f97', '#ffffff'],
      neon: ['#ff7ac8', '#4fd8ff'], icon: 'donut', roofFood: 'donut',
      sign: { shape: 'round', background: '#5b2a4a', ink: '#ffc4de', text: 'DONUTS' },
    },
    items: [{ id: 'donut_glazed', name: 'Glazed Donut Box', emoji: '🍩', price: 9 }],
  },
  {
    id: 'shop_golden_crust',
    name: 'Golden Crust Bakery',
    shortName: 'Golden Crust',
    emoji: '🥖',
    tile: findTile('K'),
    look: {
      building: 'cottage', wall: '#f6e3bd', trim: '#8a5a34', awning: ['#c98a3c', '#fff6e2'],
      neon: ['#ffb347', '#ffe9b8'], icon: 'bread',
      sign: { shape: 'square', background: '#6b4023', ink: '#ffe3ad', text: 'BAKERY' },
    },
    items: [{ id: 'bread_baguette', name: 'Warm Baguette', emoji: '🥖', price: 3 }],
  },
  {
    id: 'shop_cluck_yeah',
    name: 'Cluck Yeah Fried Chicken',
    shortName: 'Cluck Yeah!',
    emoji: '🍗',
    tile: findTile('F'),
    look: {
      building: 'townhouse', wall: '#f2b632', trim: '#c22f27', awning: ['#c22f27', '#fff3d6'],
      neon: ['#ffb02e', '#ff3b30'], icon: 'chicken', roofFood: 'chicken',
      sign: { shape: 'blade', background: '#2a1216', ink: '#ffc93c', text: 'CRISPY' },
    },
    items: [{ id: 'chicken_bucket', name: 'Crispy Bucket', emoji: '🍗', price: 16 }],
  },
  {
    id: 'shop_petal_stem',
    name: 'Petal & Stem Flowers',
    shortName: 'Petal & Stem',
    emoji: '💐',
    tile: findTile('L'),
    look: {
      building: 'cottage', wall: '#d9c7ea', trim: '#4f6b4a', awning: ['#6f9a63', '#fdf6ff'],
      neon: ['#ff7ad1', '#9dff8a'], icon: 'flower',
      sign: { shape: 'round', background: '#39523a', ink: '#fbe4ff', text: 'FLOWERS' },
    },
    items: [{ id: 'flower_bouquet', name: 'Spring Bouquet', emoji: '💐', price: 18 }],
  },
  {
    id: 'shop_green_acre',
    name: 'Green Acre Farm Stand',
    shortName: 'Green Acre',
    emoji: '🍎',
    tile: findTile('M'),
    look: {
      building: 'stand', wall: '#b98550', trim: '#7a4f2c', awning: ['#4f9a4a', '#fff6e2'],
      neon: ['#ff4b3e', '#a6ff5c'], icon: 'apple',
      sign: { shape: 'square', background: '#7a4f2c', ink: '#fff0cf', text: 'FARM FRESH' },
    },
    items: [{ id: 'market_basket', name: 'Fruit Basket', emoji: '🍎', price: 11 }],
  },
];
