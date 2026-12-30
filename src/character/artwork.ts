import { canvas, rasterLayer } from './model.ts'
import type { Slot } from './model.ts'

const pngs = import.meta.env && import.meta.glob<string>('../../assets/character/**/*.png', {
  eager: true, import: 'default', query: '?url',
})

export function registeredLayer(id: string, label: string, slot: Slot, file: string) {
  const path = 'assets/character/' + file
  const src = pngs?.['../../' + path]
  return src ? rasterLayer(id, label, slot, src, path, canvas) : undefined
}

export function hairstyleLayers(figureId: string, id: string, label: string) {
  const path = `hair/${figureId}/${id}`
  const back = registeredLayer(`hair-${id}-back`, label, 'hair-back', path + '/hair_back.png')
  const front = registeredLayer(`hair-${id}-front`, label, 'hair-front', path + '/hair_front.png')
  const legacy = () => registeredLayer(`hair-${id}-front`, label, 'hair-front', path + '/hair.png')
  return [back, front ?? (back ? undefined : legacy())].filter((layer) => layer !== undefined)
}
