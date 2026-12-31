import { useEffect, useState } from 'react'
import type { Point } from './catalog.ts'
import { objectDimensions, rotate } from './roomGeometry.ts'
import type { Bounds } from './roomGeometry.ts'
import { avatarCenterOffsetY } from './model.ts'
import type { RoomObject } from './model.ts'

type Mask = { width: number; height: number; pixels: Uint8ClampedArray; bounds: Bounds }
const masks = new Map<string, Mask | null>()
const alphaThreshold = 8

function artworkMask(image: HTMLImageElement) {
  const src = image.src
  if (!image.complete || !image.naturalWidth || !image.naturalHeight) return null
  if (masks.has(src)) return masks.get(src) ?? null
  let mask: Mask | null = null
  try {
    const canvas = document.createElement('canvas')
    const ratio = Math.min(1, 512 / Math.max(image.naturalWidth, image.naturalHeight))
    const width = canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio))
    const height = canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio))
    const context = canvas.getContext('2d')
    if (context) {
      context.drawImage(image, 0, 0, width, height)
      const { data: pixels } = context.getImageData(0, 0, width, height)
      let left = width, top = height, right = 0, bottom = 0
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          if (pixels[(y * width + x) * 4 + 3] < alphaThreshold) continue
          left = Math.min(left, x)
          top = Math.min(top, y)
          right = Math.max(right, x + 1)
          bottom = Math.max(bottom, y + 1)
        }
      }
      if (right > left && bottom > top) {
        mask = { width, height, pixels, bounds: { left: left / width, right: right / width,
          top: top / height, bottom: bottom / height } }
      }
    }
  } catch {
    // The full image box remains usable if pixel access is unavailable.
  }
  masks.set(src, mask)
  return mask
}

function fittedSize(object: RoomObject, image: HTMLImageElement) {
  const box = objectDimensions(object)
  const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight)
  return { width: image.naturalWidth * fit, height: image.naturalHeight * fit }
}

export function useVisualBounds(object: RoomObject, image: HTMLImageElement | null): Bounds {
  const [, refresh] = useState(0)
  useEffect(() => {
    if (!image || masks.has(image.src)) return
    const loaded = () => refresh((version) => version + 1)
    if (image.complete && image.naturalWidth) {
      loaded()
      return
    }
    image.addEventListener('load', loaded)
    return () => image.removeEventListener('load', loaded)
  }, [image])
  const mask = image && artworkMask(image)
  const size = mask && image ? fittedSize(object, image) : objectDimensions(object)
  const { left, right, top, bottom } = mask?.bounds ?? { left: 0, right: 1, top: 0, bottom: 1 }
  const flipped = object.kind === 'item' && object.flipped
  const centerY = object.kind === 'avatar' ? avatarCenterOffsetY : 0
  return {
    left: (flipped ? 0.5 - right : left - 0.5) * size.width,
    right: (flipped ? 0.5 - left : right - 0.5) * size.width,
    top: centerY + (top - 0.5) * size.height,
    bottom: centerY + (bottom - 0.5) * size.height,
  }
}

export function hitsArtwork(object: RoomObject, image: HTMLImageElement | null, point: Point) {
  if (object.kind !== 'item' || !image) return true
  const mask = artworkMask(image)
  if (!mask) return true
  const local = rotate({ x: (point.x - object.x) / object.scale, y: (point.y - object.y) / object.scale }, -object.rotation)
  const size = fittedSize(object, image)
  const x = Math.floor((0.5 + (object.flipped ? -local.x : local.x) / size.width) * mask.width)
  const y = Math.floor((0.5 + local.y / size.height) * mask.height)
  return x >= 0 && x < mask.width && y >= 0 && y < mask.height
    && mask.pixels[(y * mask.width + x) * 4 + 3] >= alphaThreshold
}
