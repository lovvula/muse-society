export const slots = [
  'hair-back', 'behind-body', 'body', 'head', 'face', 'nose', 'lips', 'eyes', 'iris', 'brows',
  'lashes', 'freckles', 'moles', 'makeup', 'shoes', 'base-clothing', 'bottom', 'top',
  'dress', 'clothing', 'outerwear', 'jewelry', 'bag', 'accessories', 'hair-front', 'above-hair',
] as const

export type Slot = typeof slots[number]
export type FootPose = 'flat' | 'heels'
export type Frame = { x: number; y: number; width: number; height: number }
export type Landmark = { id: string; label: string; x: number; y: number; estimated?: true }

export const canvas: Frame = { x: 0, y: 0, width: 1024, height: 1536 }
export const CHARACTER_BASE_SCALE = 1.15
// Ground contact in master coordinates. The full-body camera includes padding below it.
export const characterGround = { x: canvas.width / 2, y: 1483 }
export const cameras = {
  full: { x: 112, y: -2, width: 800, height: 1540 },
  close: { x: 267, y: -5, width: 495, height: 569 },
  profile: { x: 408, y: 27, width: 214, height: 214 },
} satisfies Record<string, Frame>

type Raster = { kind: 'raster'; src: string; file: string }
type Dots = {
  kind: 'dots'
  dots: readonly { x: number; y: number; radius: number; opacity: number }[]
  color: string
}

export type Layer = Frame & {
  id: string
  label: string
  slot: Slot
  art: Raster | Dots
  scale: number
  opacity: number
  visible: boolean
  order?: number
  tint?: string
  clip?: string
  mask?: Frame & { src: string; file: string }
}

export type Figure = {
  id: string
  layers: readonly Layer[]
  heelsBody?: Layer
  landmarks: readonly Landmark[]
}

export const slotLabels: Record<Slot, string> = {
  'hair-back': 'Волосы сзади', 'behind-body': 'За телом', body: 'Тело', head: 'Голова', face: 'Форма лица',
  nose: 'Нос', lips: 'Губы', eyes: 'Глаза', iris: 'Радужка', brows: 'Брови',
  lashes: 'Ресницы', freckles: 'Веснушки', moles: 'Родинки', makeup: 'Макияж',
  'base-clothing': 'Нижнее бельё и базовый комплект', clothing: 'Одежда', shoes: 'Обувь',
  bottom: 'Брюки и юбки', top: 'Топы', dress: 'Платья', outerwear: 'Верхняя одежда',
  jewelry: 'Украшения', bag: 'Сумки', accessories: 'Аксессуары', 'hair-front': 'Волосы спереди',
  'above-hair': 'Поверх волос',
}

export function layerOrder(layer: Layer) {
  return layer.order ?? (slots.indexOf(layer.slot) + 1) * 10
}

export function orderLayers(layers: readonly Layer[]) {
  return layers.filter((layer) => layer.visible && layer.opacity > 0)
    .sort((left, right) => layerOrder(left) - layerOrder(right))
}

export function rasterLayer(
  id: string, label: string, slot: Slot, src: string, file: string, frame: Frame,
): Layer {
  return {
    id, label, slot, art: { kind: 'raster', src, file }, ...frame,
    scale: 1, opacity: 1, visible: true,
  }
}
