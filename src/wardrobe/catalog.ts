import { normalizeSearch } from '../ui/search.ts'
import type { FootPose, Frame, Slot } from '../character/model.ts'

export const categories = [
  'top', 'bottom', 'skirt', 'dress', 'outerwear', 'shoes', 'bag', 'accessories',
] as const

export type Category = typeof categories[number]
type ItemCategory = Exclude<Category, 'skirt'> | 'jewelry'
export type GarmentLayer = {
  file: string
  frame?: Frame
  slot?: Extract<Slot, 'behind-body' | 'above-hair'>
  scale?: number
  order?: number
  tint?: string
}

export type Garment = {
  id: string
  name: string
  accessoryKind?: 'glasses' | 'headwear' | 'belts' | 'scarves' | 'gloves' | 'other'
  salonOnly?: boolean
  jewelryKind?: JewelryKind
  category: ItemCategory
  slot: ItemCategory
  subcategory: string
  thumbnail: string
  thumbnailTint?: string
  layers: readonly [GarmentLayer, ...GarmentLayer[]]
  color: string
  collection: string
  price?: number
  currency?: 'Coins' | 'Gems'
  rarity?: 'common' | 'rare' | 'epic' | 'legendary'
  owned: boolean
  limited?: boolean
  sole?: 'flat' | 'high-heel'
  footPose?: FootPose
  incompatibleSlots?: readonly ItemCategory[]
  incompatibleIds?: readonly string[]
  temporary?: boolean
}

function sample(
  id: string, name: string, slot: ItemCategory, subcategory: string, color: string,
  shape: string, [x, y, width, height]: [number, number, number, number],
  { layerSlot, ...options }: Partial<Garment> & { layerSlot?: GarmentLayer['slot'] } = {},
): Garment {
  const file = 'temporary/' + shape + '.svg'
  return {
    id, name, category: slot, slot, subcategory, color,
    thumbnail: file, thumbnailTint: color,
    layers: [{ file, frame: { x, y, width, height }, tint: color, slot: layerSlot }],
    collection: 'Atelier', price: 0, currency: 'Coins', rarity: 'common', owned: true,
    temporary: true, ...options,
  }
}

export const garments: readonly Garment[] = [
  {
    id: 'everyday-tee',
    name: 'Everyday Tee',
    category: 'top',
    slot: 'top',
    subcategory: 'Футболка',
    thumbnail: 'thumbnails/everyday-tee-thumb.png',
    layers: [{ file: 'classic/top/everyday-tee-front.png' }],
    color: '#f0edec',
    collection: 'Muse Essentials',
    price: 0,
    currency: 'Coins',
    rarity: 'common',
    owned: true,
  },
  sample('rose', 'Розовый шёлк', 'top', 'Блуза', '#e798a8', 'blouse', [335, 266, 360, 351]),
  sample('midnight', 'Полночь', 'top', 'Топ', '#424464', 'satin', [399, 258, 230, 355]),
  sample('ivory', 'Айвори', 'top', 'Блуза', '#fff0d4', 'blouse', [335, 266, 360, 351]),
  sample('aqua', 'Лагуна', 'top', 'Топ', '#66bbb8', 'satin', [399, 258, 230, 355]),
  {
    id: 'classic-denim',
    name: 'Classic Denim',
    category: 'bottom',
    slot: 'bottom',
    subcategory: 'Джинсы',
    thumbnail: 'thumbnails/classic-denim-thumb.png',
    layers: [{ file: 'classic/bottom/classic-denim-front.png' }],
    color: '#7898b5',
    collection: 'Muse Essentials',
    price: 0,
    currency: 'Coins',
    rarity: 'common',
    owned: true,
  },
  sample('pleats', 'Плиссе', 'bottom', 'Юбка', '#8e5169', 'skirt', [330, 510, 365, 435]),
  sample('tailored', 'Палаццо', 'bottom', 'Брюки', '#43425a', 'pants', [331, 505, 480, 944]),
  sample('pearl', 'Жемчуг', 'bottom', 'Юбка', '#f9e8ca', 'skirt', [330, 510, 365, 435]),
  {
    id: 'velvet-midnight-dress',
    name: 'Бархатная полночь',
    category: 'dress',
    slot: 'dress',
    subcategory: 'Бархатное платье мини',
    thumbnail: 'thumbnails/velvet-midnight-dress-thumb-v2.png',
    layers: [
      {
        file: 'classic/dress/velvet-midnight-dress-shoulder.png',
        frame: { x: 580, y: 258, width: 42, height: 106 },
      },
      {
        file: 'classic/dress/velvet-midnight-dress-front-v2.png',
        frame: { x: 256, y: 195, width: 512, height: 768 },
      },
    ],
    color: '#780b24',
    collection: 'Velvet Midnight',
    owned: true,
    temporary: false,
  },
  {
    id: 'soft-dress',
    name: 'Soft Dress',
    category: 'dress',
    slot: 'dress',
    subcategory: 'Платье макси',
    thumbnail: 'thumbnails/soft-dress-thumb.png',
    layers: [{ file: 'classic/dress/soft-dress-front.png' }],
    color: '#242323',
    collection: 'Muse Essentials',
    price: 0,
    currency: 'Coins',
    rarity: 'common',
    owned: true,
  },
  sample('gala', 'Гранат', 'dress', 'Платье миди', '#b03659', 'dress', [316, 258, 410, 866]),
  sample('noir', 'Нуар', 'dress', 'Платье миди', '#3e374f', 'dress', [316, 258, 410, 866]),
  sample('jacket', 'Кашемир', 'outerwear', 'Жакет', '#e2bb96', 'jacket', [301, 253, 429, 472],
    { incompatibleIds: ['rose', 'ivory'] }),
  {
    id: 'daily-sneakers',
    name: 'Daily Sneakers',
    category: 'shoes',
    slot: 'shoes',
    subcategory: 'Кеды',
    thumbnail: 'thumbnails/daily-sneakers-thumb.png',
    layers: [{ file: 'classic/shoes/daily-sneakers-front.png' }],
    color: '#ebe7e1',
    sole: 'flat',
    collection: 'Muse Essentials',
    price: 0,
    currency: 'Coins',
    rarity: 'common',
    owned: true,
  },
  {
    id: 'classic-heels',
    name: 'Classic Heels',
    category: 'shoes',
    slot: 'shoes',
    subcategory: 'Туфли-лодочки',
    thumbnail: 'thumbnails/classic-heels-thumb.png',
    layers: [{ file: 'classic/shoes/classic-heels-front.png' }],
    color: '#262527',
    sole: 'high-heel',
    collection: 'Muse Essentials',
    price: 0,
    currency: 'Coins',
    rarity: 'common',
    owned: true,
  },
  {
    id: 'golden-heels',
    name: 'Golden Heels',
    category: 'shoes',
    slot: 'shoes',
    subcategory: 'Босоножки',
    thumbnail: 'thumbnails/golden-heels-thumb.png',
    layers: [
      { file: 'classic/shoes/golden-heels-back.png', slot: 'behind-body' },
      { file: 'classic/shoes/golden-heels-front.png' },
    ],
    color: '#c4a471',
    collection: 'Velvet Midnight',
    sole: 'high-heel',
    footPose: 'heels',
    limited: true,
    owned: false,
  },
  sample('boots', 'Эспрессо', 'shoes', 'Сапоги', '#663c3a', 'boots', [342, 1050, 504, 454]),
  sample('bag-bordeaux', 'Бордо', 'bag', 'Сумка', '#96324f', 'bag', [637, 793, 176, 166], {
    layers: [
      { file: 'temporary/handle.svg', frame: { x: 660, y: 765, width: 118, height: 110 }, slot: 'behind-body' },
      { file: 'temporary/bag.svg', frame: { x: 637, y: 793, width: 176, height: 166 }, tint: '#96324f' },
    ],
  }),
  sample('pendant', 'Камея', 'jewelry', 'Колье', '#ffdc91', 'pendant', [472, 237, 96, 114]),
  sample('bow', 'Бархат', 'accessories', 'Бант', '#b6375d', 'bow', [536, 30, 104, 100], {
    layerSlot: 'above-hair', salonOnly: true,
  }),
]

const wardrobeItems = garments.filter(item => !item.salonOnly)
export const wardrobeById = new Map(wardrobeItems.map(item => [item.id, item]))
export const ownedItems = wardrobeItems.filter(item => item.owned)
export const accessories = garments.filter(item => item.owned && item.category === 'accessories' && item.salonOnly)
export const ownedById = new Map(ownedItems.map(item => [item.id, item]))

export function wardrobeInventory(player: string): ReadonlyMap<string, Garment> {
  if (player !== 'i.m.ulyana') return ownedById
  return new Map(wardrobeItems.filter(item => item.owned || item.id === 'golden-heels')
    .map(item => [item.id, item]))
}

export const categoryLabels: Record<Category, string> = {
  top: 'Футболки и топы', bottom: 'Брюки и джинсы', skirt: 'Юбки', dress: 'Платья',
  outerwear: 'Верхняя одежда', shoes: 'Обувь', bag: 'Сумки', accessories: 'Аксессуары',
}
export function garmentCategory(item: Garment): Category | 'jewelry' {
  return item.category === 'bottom' && /юбк/i.test(item.subcategory) ? 'skirt' : item.category
}
export const jewelryCategories = [
  ['earrings', 'Серьги'], ['necklaces', 'Колье и цепочки'], ['rings', 'Кольца'],
  ['bracelets', 'Браслеты'], ['piercing', 'Пирсинг'],
] as const
export type JewelryKind = typeof jewelryCategories[number][0]
export function jewelryKind(item: Garment): JewelryKind { return item.jewelryKind ?? 'necklaces' }

export function filterGarments(inventory: ReadonlyMap<string, Garment>, category: Category, query: string): Garment[] {
  const search = normalizeSearch(query)
  return [...inventory.values()].filter(item => garmentCategory(item) === category && normalizeSearch(item.name).includes(search))
}
