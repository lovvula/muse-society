import { canvas, rasterLayer } from '../character/model.ts'
import type { FootPose, Layer } from '../character/model.ts'
import { wardrobeById } from './catalog.ts'
import type { Garment } from './catalog.ts'
import type { Outfit } from './model.ts'

const files = import.meta.env && import.meta.glob<string>('../../assets/wardrobe/**/*.{svg,png,webp}', {
  eager: true, import: 'default', query: '?url',
})

export function artwork(file: string) {
  const path = '../../assets/wardrobe/' + file
  return files ? files[path] : new URL(path, import.meta.url).href
}

export function itemLayers(item: Garment): Layer[] {
  return item.layers.map(({ file, frame, scale, slot, order, tint }, index) => ({
    ...rasterLayer('wear-' + item.id + '-' + index, item.name, slot ?? item.slot, artwork(file),
      'assets/wardrobe/' + file, frame ?? canvas),
    scale: scale ?? 1, order, tint,
  }))
}

export function outfitLayers(outfit: Outfit): Layer[] {
  return outfit.flatMap(id => {
    const item = wardrobeById.get(id)
    return item ? itemLayers(item) : []
  })
}

export function outfitFootPose(outfit: Outfit): FootPose {
  const shoes = outfit.map(id => wardrobeById.get(id)).find(item => item?.slot === 'shoes')
  return shoes?.footPose ?? 'flat'
}
