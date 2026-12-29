import { canvas, rasterLayer } from './model.ts'
import type { Figure, Layer } from './model.ts'
import { bodyLandmarks } from './registration.ts'

const bodyFile = 'assets/source/body_master.png'
const portraitFile = 'assets/source/face_master.png'

export const bodyMaster = rasterLayer(
  'body-master', 'Мастер-ассет тела', 'body',
  new URL('../../assets/source/body_master.png', import.meta.url).href, bodyFile, canvas,
)

export const portraitReference: Layer = {
  ...rasterLayer(
    'portrait-reference', 'Портрет · референс', 'head',
    new URL('../../assets/source/face_master.png', import.meta.url).href, portraitFile,
    { x: 350.4, y: 8.9, width: 1254, height: 1254 },
  ),
  scale: 0.257, opacity: 0.5, visible: false,
}

export const figures: readonly Figure[] = [
  { id: 'classic', layers: [bodyMaster], landmarks: bodyLandmarks },
]
