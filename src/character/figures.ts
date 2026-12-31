import { canvas, rasterLayer } from './model.ts'
import type { Figure, Layer } from './model.ts'
import { hairstyleLayers, registeredLayer } from './artwork.ts'
import { bodyLandmarks } from './registration.ts'

const bodyFile = 'assets/source/body_master.png'
const portraitFile = 'assets/source/face_master.png'

const master = rasterLayer(
  'body-master', 'Мастер-ассет тела', 'body',
  new URL('../../assets/source/body_master.png', import.meta.url).href, bodyFile, canvas,
)

// Partition the embedded lock without adding artwork or clipping garments.
const frontLock = 'M 396 223 C 423 221 455 220 488 211 C 490 230 491 253 489 276 '
    + 'C 487 308 479 336 466 354 C 455 370 450 390 456 405 '
    + 'C 461 421 475 431 476 447 C 477 465 468 480 452 488 '
    + 'C 441 494 438 499 445 504 C 435 502 431 496 428 489 '
    + 'C 420 493 412 493 407 489 C 415 487 421 478 419 464 '
    + 'C 411 465 400 464 389 460 C 374 454 367 447 366 435 '
    + 'C 365 422 372 409 380 401 C 386 394 385 385 379 375 '
    + 'C 368 372 360 366 355 360 C 348 352 346 338 347 323 '
    + 'C 343 296 352 270 372 251 C 384 242 392 232 396 223 Z'

export const bodyMaster: Layer = {
  ...master,
  clip: `M 0 0 H ${canvas.width} V ${canvas.height} H 0 Z ${frontLock}`,
}

// Registered on the master canvas. The calves and feet are fitted using the
// original skin artwork so the rest of the figure can stay at the same origin.
const legacyHeelsBody: Layer = {
  ...rasterLayer(
    'body-master-heels', 'Фигура на каблуках', 'body',
    new URL('../../assets/derived/body-master-heels.png', import.meta.url).href,
    'assets/derived/body-master-heels.png', canvas,
  ),
  clip: bodyMaster.clip,
}

export const classicLegacyHair: Layer = {
  ...master,
  id: 'hair-original-front',
  label: 'Исходные волны · передний локон',
  slot: 'hair-front',
  clip: frontLock,
}

const classicBody = registeredLayer('body-classic', 'Фигура', 'body', 'figures/classic/body.png')
const classicBaseClothing = registeredLayer(
  'base-clothing-classic', 'Базовый комплект', 'base-clothing', 'figures/classic/base_clothing.png',
)
export const classicHasModularBase = Boolean(
  classicBody && hairstyleLayers('classic', 'original', 'Исходные волны').length,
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
  {
    id: 'classic',
    layers: classicHasModularBase && classicBody
      ? [classicBody, ...(classicBaseClothing ? [classicBaseClothing] : [])]
      : [bodyMaster],
    heelsBody: classicHasModularBase
      ? registeredLayer('body-classic-heels', 'Фигура на каблуках', 'body', 'figures/classic/body_heels.png')
      : legacyHeelsBody,
    landmarks: bodyLandmarks,
  },
]
