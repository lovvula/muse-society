import { findFurniture } from './catalog.ts'
import type { Point } from './catalog.ts'
import { apartment, avatarDimensions, avatarMaxTop, objectScaleLimits, patchObject, roomPositionInset } from './model.ts'
import type { Item, RoomObject } from './model.ts'

export type Bounds = { left: number; top: number; right: number; bottom: number }
export type Corner = 'nw' | 'ne' | 'se' | 'sw'
export type Side = 'w' | 'e'
export const corners: readonly Corner[] = ['nw', 'ne', 'se', 'sw']
export const sides: readonly Side[] = ['w', 'e']

export function objectDimensions(object: RoomObject) {
  return (object.kind === 'avatar' ? avatarDimensions : findFurniture(object.itemId))
    ?? { width: 100, height: 100 }
}

export function rotate(point: Point, degrees: number): Point {
  const radians = degrees * Math.PI / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  return { x: point.x * cos - point.y * sin, y: point.x * sin + point.y * cos }
}

export function handlePoint(bounds: Bounds, handle: Corner | Side): Point {
  return {
    x: handle.endsWith('w') ? bounds.left : bounds.right,
    y: handle.startsWith('n') ? bounds.top : handle.startsWith('s') ? bounds.bottom : (bounds.top + bounds.bottom) / 2,
  }
}

export function scenePoint(object: RoomObject, local: Point): Point {
  const offset = rotate(local, object.kind === 'item' ? object.rotation : 0)
  return { x: object.x + offset.x * object.scale, y: object.y + offset.y * object.scale }
}

export function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

const opposite: Record<Corner, Corner> = { nw: 'se', ne: 'sw', se: 'nw', sw: 'ne' }

export function resizeFromCorner(object: RoomObject, bounds: Bounds, corner: Corner, delta: Point) {
  const rotation = object.kind === 'item' ? object.rotation : 0
  const fixed = handlePoint(bounds, opposite[corner])
  const moving = handlePoint(bounds, corner)
  const diagonal = rotate({ x: moving.x - fixed.x, y: moving.y - fixed.y }, rotation)
  const offset = rotate(fixed, rotation)
  const requested = object.scale + (delta.x * diagonal.x + delta.y * diagonal.y)
    / (diagonal.x ** 2 + diagonal.y ** 2)

  // Limit the scale before deriving the center so the fixed corner stays put at room edges.
  const limits = objectScaleLimits(object)
  let min = limits.min
  let max = limits.max
  for (const [center, component, length] of [
    [object.x, offset.x, apartment.width], [object.y, offset.y, apartment.height],
  ]) {
    if (Math.abs(component) < 1e-8) continue
    const pinned = center + component * object.scale
    const a = (pinned - roomPositionInset) / component
    let b = (pinned - length + roomPositionInset) / component
    if (object.kind === 'avatar' && length === apartment.height) {
      // The torso can extend below the room while the upper part stays reachable.
      if (component > 0) b = Math.min(b, (pinned - avatarMaxTop) / avatarDimensions.height)
      else if (pinned <= avatarMaxTop) b = Infinity
    }
    min = Math.max(min, Math.ceil((Math.min(a, b) - 1e-8) * 100) / 100)
    max = Math.min(max, Math.floor((Math.max(a, b) + 1e-8) * 100) / 100)
  }
  const { scale } = patchObject(object, { scale: clamp(requested, min, max) })
  return patchObject(object, {
    scale, x: object.x + offset.x * (object.scale - scale), y: object.y + offset.y * (object.scale - scale),
  })
}

export function flipAcrossSide(item: Item, bounds: Bounds, side: Side, delta: Point, margin: number, crossed: boolean) {
  const direction = side === 'w' ? 1 : -1
  const distance = rotate(delta, -item.rotation).x * direction - (bounds.right - bounds.left) * item.scale
  if (distance > margin) return true
  if (distance < -margin) return false
  return crossed
}
