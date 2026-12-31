import entries from './furniture.json' with { type: 'json' }

export const categories = [
  ['all', 'Все предметы'], ['furniture', 'Мебель'], ['decor', 'Декор'],
  ['lighting', 'Освещение'], ['textiles', 'Текстиль'], ['finishes', 'Отделка'], ['plants', 'Растения'],
] as const

export type Category = typeof categories[number][0]
export type Point = { x: number; y: number }
export type ScaleLimits = { default: number; min: number; max: number }
export type FurnitureAction = 'wardrobe' | 'look' | 'makeup' | 'jewelry' | 'photo' | 'tasks'
export type Furniture = {
  id: string
  name: string
  category: Exclude<Category, 'all'>
  asset: string
  thumbnail: string
  unlitAsset?: string
  width: number
  height: number
  scale: ScaleLimits
  quantity: number
  spawn: Point
  temporary?: boolean
  action?: FurnitureAction
}

export const furniture = entries as readonly Furniture[]
const furnitureById = new Map(furniture.map((entry) => [entry.id, entry]))

export function findFurniture(id: string) {
  return furnitureById.get(id)
}

export function filterFurniture(category: Category, query: string) {
  const search = query.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е')
  return furniture.filter(({ category: itemCategory, name }) =>
    (category === 'all' || itemCategory === category)
    && name.toLocaleLowerCase('ru').replaceAll('ё', 'е').includes(search),
  )
}
