import { isRecord, readSave, writeSave } from '../persistence.ts'
import { findFurniture } from './catalog.ts'
import { apartment, avatarId, avatarWaistView, defaultAvatar, defaultRoom, itemAt, legacyAvatarWaistY, patchObject } from './model.ts'
import type { ObjectPatch, Room, RoomObject } from './model.ts'

export const roomStorageKey = `muse-society.apartment.${apartment.id}`

function parsePatch(value: Record<string, unknown>): ObjectPatch {
  return {
    x: typeof value.x === 'number' ? value.x : undefined,
    y: typeof value.y === 'number' ? value.y : undefined,
    scale: typeof value.scale === 'number' ? value.scale : undefined,
    rotation: typeof value.rotation === 'number' ? value.rotation : undefined,
    flipped: typeof value.flipped === 'boolean' ? value.flipped : undefined,
    visible: typeof value.visible === 'boolean' ? value.visible : undefined,
    lightsOn: typeof value.lightsOn === 'boolean' ? value.lightsOn : undefined,
  }
}

export function readRoom(storage: Pick<Storage, 'getItem'>): Room {
  const layout = readSave(storage, roomStorageKey, 'layout')
  if (!isRecord(layout) || layout.roomId !== apartment.id || !Array.isArray(layout.objects)) return defaultRoom

  const seen = new Set<string>()
  const counts = new Map<string, number>()
  const objects: RoomObject[] = []
  for (const value of layout.objects) {
    if (!isRecord(value) || typeof value.id !== 'string' || !value.id || seen.has(value.id)) continue
    if (value.kind === 'avatar' && value.id === avatarId) {
      const patch = parsePatch(value)
      // Reframe layouts saved with the previous waist shortcut.
      if (patch.scale === avatarWaistView.scale && patch.y === legacyAvatarWaistY) patch.y = avatarWaistView.y
      objects.push(patchObject(defaultAvatar, patch))
    } else if (value.kind === 'item' && value.id !== avatarId && typeof value.itemId === 'string') {
      const definition = findFurniture(value.itemId)
      const count = counts.get(value.itemId) ?? 0
      if (!definition || count >= definition.quantity) continue
      const base = itemAt(definition.id, value.id, definition.spawn)
      objects.push(patchObject(base, parsePatch(value)))
      counts.set(definition.id, count + 1)
    } else {
      continue
    }
    seen.add(value.id)
  }
  if (!seen.has(avatarId)) objects.unshift(defaultAvatar)
  return { objects }
}

export function writeRoom(storage: Pick<Storage, 'setItem'>, room: Room) {
  writeSave(storage, roomStorageKey, 'layout', {
    roomId: apartment.id,
    objects: room.objects.map((object, layer) => ({ ...object, layer })),
  })
}
