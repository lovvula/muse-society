import type { Frame, Slot } from '../character/model.ts'

export const categories = [
  'top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'jewelry',
] as const satisfies readonly Slot[]

export type Category = typeof categories[number]
type ItemCategory = Category | 'accessories'
export type GarmentLayer = {
  file: string
  frame?: Frame
  order?: number
  scale?: number
  tint?: string
}

export type Garment = {
  id: string
  name: string
  category: ItemCategory
  slot: ItemCategory
  subcategory: string
  thumbnail: string
  thumbnailTint?: string
  layers: readonly [GarmentLayer, ...GarmentLayer[]]
  color: string
  collection: string
  price: number
  currency: 'Coins' | 'Gems'
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  owned: boolean
  incompatibleSlots?: readonly ItemCategory[]
  incompatibleIds?: readonly string[]
  temporary?: boolean
}

function sample(
  id: string, name: string, slot: ItemCategory, subcategory: string, color: string,
  shape: string, [x, y, width, height]: [number, number, number, number],
  options: Partial<Garment> = {},
): Garment {
  const file = 'temporary/' + shape + '.svg'
  return {
    id, name, category: slot, slot, subcategory, color,
    thumbnail: file, thumbnailTint: color,
    layers: [{ file, frame: { x, y, width, height }, tint: color }],
    collection: 'Atelier', price: 0, currency: 'Coins', rarity: 'common', owned: true,
    temporary: true, ...options,
  }
}

export const garments: readonly Garment[] = [
  sample('rose', 'Розовый шёлк', 'top', 'Блуза', '#e798a8', 'blouse', [335, 266, 360, 351]),
  sample('midnight', 'Полночь', 'top', 'Топ', '#424464', 'satin', [399, 258, 230, 355]),
  sample('ivory', 'Айвори', 'top', 'Блуза', '#fff0d4', 'blouse', [335, 266, 360, 351]),
  sample('aqua', 'Лагуна', 'top', 'Топ', '#66bbb8', 'satin', [399, 258, 230, 355]),
  sample('pleats', 'Плиссе', 'bottom', 'Юбка', '#8e5169', 'skirt', [330, 510, 365, 435]),
  sample('tailored', 'Палаццо', 'bottom', 'Брюки', '#43425a', 'pants', [331, 505, 480, 944]),
  sample('pearl', 'Жемчуг', 'bottom', 'Юбка', '#f9e8ca', 'skirt', [330, 510, 365, 435]),
  sample('gala', 'Гранат', 'dress', 'Платье миди', '#b03659', 'dress', [316, 258, 410, 866]),
  sample('noir', 'Нуар', 'dress', 'Платье миди', '#3e374f', 'dress', [316, 258, 410, 866]),
  sample('jacket', 'Кашемир', 'outerwear', 'Жакет', '#e2bb96', 'jacket', [301, 253, 429, 472],
    { incompatibleIds: ['rose', 'ivory'] }),
  sample('boots', 'Эспрессо', 'shoes', 'Сапоги', '#663c3a', 'boots', [342, 1050, 504, 454]),
  sample('bag-bordeaux', 'Бордо', 'bag', 'Сумка', '#96324f', 'bag', [637, 793, 176, 166], {
    layers: [
      { file: 'temporary/handle.svg', frame: { x: 660, y: 765, width: 118, height: 110 }, order: 5 },
      { file: 'temporary/bag.svg', frame: { x: 637, y: 793, width: 176, height: 166 }, tint: '#96324f' },
    ],
  }),
  sample('pendant', 'Камея', 'jewelry', 'Колье', '#ffdc91', 'pendant', [472, 237, 96, 114]),
  sample('bow', 'Бархат', 'accessories', 'Бант', '#b6375d', 'bow', [536, 30, 104, 100]),
]

export const ownedItems = garments.filter(item => item.owned && item.category !== 'accessories')
export const accessories = garments.filter(item => item.owned && item.category === 'accessories')
export const ownedById = new Map(ownedItems.map(item => [item.id, item]))
