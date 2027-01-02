import { isRecord, readSave, writeSave } from '../persistence.ts'
import { accessories, jewelryKind, ownedById } from './catalog.ts'
import type { Garment } from './catalog.ts'

export type Outfit = readonly string[]
export type Look = { id: string; name: string; outfit: Outfit }
export type Wardrobe = { current: Outfit; previous: Outfit | null; looks: Look[]; legacyAccessory?: string }

export const initialWardrobe: Wardrobe = { current: [], previous: null, looks: [] }
export const storageKey = 'muse-society.wardrobe'
export const maxNameLength = 40

function excludes(a: Garment, b: Garment) {
  return (a.slot === 'dress' && (b.slot === 'top' || b.slot === 'bottom'))
    || a.incompatibleSlots?.includes(b.slot) || a.incompatibleIds?.includes(b.id)
}

function sameOutfitSlot(a: Garment, b: Garment) {
  if (a.slot !== b.slot) return false
  if (a.slot === 'jewelry') return jewelryKind(a) === jewelryKind(b)
  if (a.slot === 'accessories') return (a.accessoryKind ?? 'other') === (b.accessoryKind ?? 'other')
  return true
}

function equip(outfit: Outfit, id: string, inventory: ReadonlyMap<string, Garment>): Outfit {
  const item = inventory.get(id)
  if (!item) return outfit
  const compatible = outfit.filter(otherId => {
    const other = inventory.get(otherId)
    return other && !sameOutfitSlot(other, item) && !excludes(item, other) && !excludes(other, item)
  })
  return [...compatible, id]
}

export function toggleItem(outfit: Outfit, id: string, inventory: ReadonlyMap<string, Garment> = ownedById): Outfit {
  return outfit.includes(id) ? outfit.filter(current => current !== id) : equip(outfit, id, inventory)
}

export function sameOutfit(a: Outfit, b: Outfit) {
  return a.length === b.length && a.every(id => b.includes(id))
}

export function changeOutfit(state: Wardrobe, current: Outfit): Wardrobe {
  if (sameOutfit(state.current, current)) return state
  return { ...state, previous: state.current, current }
}

function restoreOutfit(value: unknown, inventory: ReadonlyMap<string, Garment>): Outfit {
  if (!Array.isArray(value)) return []
  return value.reduce<Outfit>((result, id) => typeof id === 'string' ? equip(result, id, inventory) : result, [])
}

export function readWardrobe(storage: Pick<Storage, 'getItem'>, inventory: ReadonlyMap<string, Garment> = ownedById): Wardrobe {
  const data = readSave(storage, storageKey, 'wardrobe')
  if (!isRecord(data)) return initialWardrobe
  const looks: Look[] = []
  const ids = new Set<string>()
  for (const look of Array.isArray(data.looks) ? data.looks : []) {
    if (!isRecord(look) || typeof look.id !== 'string' || !look.id || ids.has(look.id)
      || typeof look.name !== 'string' || !look.name.trim() || !Array.isArray(look.outfit)) continue
    ids.add(look.id)
    looks.push({ id: look.id, name: look.name.trim().slice(0, maxNameLength), outfit: restoreOutfit(look.outfit, inventory) })
  }
  // Keep the old selection until the player explicitly saves a salon choice.
  const current = Array.isArray(data.current) ? data.current : []
  const legacyAccessory = accessories.find(item => current.includes(item.id) || item.id === data.legacyAccessory)
  return {
    ...(legacyAccessory && { legacyAccessory: legacyAccessory.id }),
    current: restoreOutfit(data.current, inventory),
    previous: Array.isArray(data.previous) ? restoreOutfit(data.previous, inventory) : null,
    looks,
  }
}

export function writeWardrobe(storage: Pick<Storage, 'setItem'>, wardrobe: Wardrobe) {
  writeSave(storage, storageKey, 'wardrobe', wardrobe)
}

// Jewelry remains salon-owned. Legacy looks may still carry an explicit jewelry selection.
export function clothingOutfit(outfit: Outfit, inventory: ReadonlyMap<string, Garment>): Outfit {
  return outfit.filter(id => inventory.get(id)?.category !== 'jewelry')
}
export function applyLook(current: Outfit, look: Outfit, inventory: ReadonlyMap<string, Garment>): Outfit {
  return look.some(id => inventory.get(id)?.category === 'jewelry') ? look
    : [...current.filter(id => inventory.get(id)?.category === 'jewelry'), ...look]
}

export function addLook(state: Wardrobe, name: string, id: string, inventory: ReadonlyMap<string, Garment>): Wardrobe {
  const label = name.trim().slice(0, maxNameLength)
  if (!label || !id) return state
  return { ...state, looks: [{ id, name: label, outfit: clothingOutfit(state.current, inventory) }, ...state.looks] }
}
