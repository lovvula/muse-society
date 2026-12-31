import { cameras, CHARACTER_BASE_SCALE, characterGround } from '../character/model.ts'
import { findFurniture } from './catalog.ts'
import type { Point } from './catalog.ts'

export const apartment = {
  id: 'starter-apartment',
  width: 1672,
  height: 941,
  background: new URL('../../assets/rooms/starter_apartment/background.png', import.meta.url).href,
}

export const avatarId = 'avatar'
export const avatarFrame = cameras.full
const avatarUnits = 268 / avatarFrame.width
const originalAvatarHeight = avatarFrame.height * avatarUnits
export const avatarDimensions = { width: 268 * CHARACTER_BASE_SCALE, height: originalAvatarHeight * CHARACTER_BASE_SCALE }
// Room saves use the original frame center. Offset the enlarged box around the ground point.
export const avatarCenterOffsetY =
  (characterGround.y - avatarFrame.y - avatarFrame.height / 2) * avatarUnits * (1 - CHARACTER_BASE_SCALE)
export const avatarTop = avatarCenterOffsetY - avatarDimensions.height / 2
export const avatarScale = { default: 1, min: 0.55, max: 5 }
export const roomPositionInset = 12
export const avatarMaxTop = apartment.height * 0.3
const waistScale = 4.65
export const avatarWaistView = {
  scale: waistScale,
  y: 36 - avatarTop * waistScale,
}
export const legacyAvatarWaistY = Math.round((36 + originalAvatarHeight * waistScale / 2) * 10) / 10

type Positioned = Point & { id: string; scale: number }
export type Avatar = Positioned & { kind: 'avatar'; id: typeof avatarId; visible: boolean }
export type Item = Positioned & { kind: 'item'; itemId: string; rotation: number; flipped: boolean; lightsOn?: boolean }
export type RoomObject = Avatar | Item
export type Room = { objects: readonly RoomObject[] }
export type ObjectPatch = Partial<Point & {
  scale: number; rotation: number; flipped: boolean; visible: boolean; lightsOn: boolean
}>
export type LayerShift = 'back' | 'backward' | 'forward' | 'front'

const fallbackItemScale = { min: 0.55, max: 1.45 }
export function objectScaleLimits(object: RoomObject) {
  return object.kind === 'avatar' ? avatarScale : findFurniture(object.itemId)?.scale ?? fallbackItemScale
}

export const defaultAvatar: Avatar = { kind: 'avatar', id: avatarId, x: 372, y: 584, scale: 1, visible: true }
export const defaultRoom: Room = { objects: [defaultAvatar] }

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function rounded(value: number, precision: number) {
  return Math.round(value * precision) / precision
}

function limit(value: number | undefined, previous: number, min: number, max: number, precision: number) {
  return value !== undefined && Number.isFinite(value)
    ? clamp(rounded(value, precision), min, max)
    : previous
}

export function patchObject<T extends RoomObject>(object: T, patch: ObjectPatch): T {
  const bounds = objectScaleLimits(object)
  const x = limit(patch.x, object.x, roomPositionInset, apartment.width - roomPositionInset, 10)
  const scale = limit(patch.scale, object.scale, bounds.min, bounds.max, 100)
  const regularMaxY = apartment.height - roomPositionInset
  const maxY = object.kind === 'avatar'
    ? Math.max(regularMaxY, Math.floor((avatarMaxTop - avatarTop * scale) * 10) / 10) : regularMaxY
  const y = limit(patch.y ?? (scale !== object.scale ? object.y : undefined), object.y, roomPositionInset, maxY, 10)

  if (object.kind === 'avatar') {
    const visible = patch.visible ?? object.visible
    return x === object.x && y === object.y && scale === object.scale && visible === object.visible
      ? object : { ...object, x, y, scale, visible }
  }
  const rotation = limit(patch.rotation, object.rotation, -180, 180, 1)
  const flipped = patch.flipped ?? object.flipped
  const lightsOn = findFurniture(object.itemId)?.unlitAsset ? patch.lightsOn ?? object.lightsOn : undefined
  return x === object.x && y === object.y && scale === object.scale
    && rotation === object.rotation && flipped === object.flipped && lightsOn === object.lightsOn
    ? object : { ...object, x, y, scale, rotation, flipped, ...(lightsOn === undefined ? {} : { lightsOn }) }
}

export function inventoryCounts(room: Room) {
  const counts = new Map<string, number>()
  for (const object of room.objects) {
    if (object.kind === 'item') counts.set(object.itemId, (counts.get(object.itemId) ?? 0) + 1)
  }
  return counts
}

export function itemAt(itemId: string, id: string, point: Point): Item {
  return patchObject({
    kind: 'item', id, itemId, x: 0, y: 0, scale: findFurniture(itemId)?.scale.default ?? 1,
    rotation: 0, flipped: false,
  }, point)
}

export function addItem(room: Room, itemId: string, id: string, point?: Point): Room {
  const definition = findFurniture(itemId)
  if (!definition || room.objects.some((object) => object.id === id)) return room
  const count = room.objects.filter((object) => object.kind === 'item' && object.itemId === itemId).length
  if (count >= definition.quantity) return room
  const offset = count * 18
  const position = point ?? { x: definition.spawn.x + offset, y: definition.spawn.y + offset }
  return { objects: [...room.objects, itemAt(itemId, id, position)] }
}

export function editObject(room: Room, id: string, patch: ObjectPatch): Room {
  const found = room.objects.find((object) => object.id === id)
  if (!found) return room
  const updated = patchObject(found, patch)
  return updated === found ? room : { objects: room.objects.map((object) => object === found ? updated : object) }
}

export function removeItem(room: Room, id: string): Room {
  const objects = room.objects.filter((object) => object.kind === 'avatar' || object.id !== id)
  return objects.length === room.objects.length ? room : { objects }
}

export function isFurnishing(object: RoomObject) {
  return object.kind === 'item' && findFurniture(object.itemId)?.category !== 'finishes'
}

export function returnAllFurnishings(room: Room): Room {
  const objects = room.objects.filter((object) => !isFurnishing(object))
  return objects.length === room.objects.length ? room : { objects }
}

export function shiftLayer(room: Room, id: string, shift: LayerShift): Room {
  const start = room.objects.findIndex((object) => object.id === id)
  if (start < 0) return room
  const last = room.objects.length - 1
  const targets = { back: 0, backward: start - 1, forward: start + 1, front: last }
  const target = clamp(targets[shift], 0, last)
  if (target === start) return room
  const objects = room.objects.slice()
  const [object] = objects.splice(start, 1)
  objects.splice(target, 0, object)
  return { objects }
}

export function roomPoint(client: Point, rect: Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>) {
  return {
    x: (client.x - rect.left) * apartment.width / rect.width,
    y: (client.y - rect.top) * apartment.height / rect.height,
  }
}

export function insideRoom(point: Point) {
  return point.x >= 0 && point.x <= apartment.width && point.y >= 0 && point.y <= apartment.height
}
