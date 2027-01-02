import { useRef, useState } from 'react'
import type { Garment } from './catalog.ts'
import { changeOutfit, addLook, applyLook, initialWardrobe, readWardrobe, toggleItem, writeWardrobe } from './model.ts'
import type { Outfit, Wardrobe } from './model.ts'

type WardrobeStorage = Pick<Storage, 'getItem' | 'setItem'>

function load(inventory: ReadonlyMap<string, Garment>, storage?: WardrobeStorage) {
  try {
    return readWardrobe(storage ?? window.localStorage, inventory)
  } catch {
    return initialWardrobe
  }
}

export function useWardrobe(inventory: ReadonlyMap<string, Garment>, storage?: WardrobeStorage) {
  const [state, setState] = useState(() => load(inventory, storage))
  const currentState = useRef(state)
  const [failed, setFailed] = useState(false)

  function update(next: Wardrobe, requireSaved = false) {
    let success = false
    try { writeWardrobe(storage ?? window.localStorage, next); setFailed(false); success = true }
    catch { setFailed(true) }
    if (success || !requireSaved) { currentState.current = next; setState(next) }
    return success
  }

  return {
    ...state, failed, inventory,
    wear: (outfit: Outfit) => update(changeOutfit(currentState.current, outfit)),
    toggle: (id: string) => update(changeOutfit(currentState.current, toggleItem(currentState.current.current, id, inventory))),
    save: () => update(currentState.current),
    wearLook: (outfit: Outfit) => update(changeOutfit(currentState.current, applyLook(currentState.current.current, outfit, inventory))),
    saveLook(name: string) {
      const current = currentState.current
      const next = addLook(current, name, crypto.randomUUID(), inventory)
      return next !== current && update(next, true)
    },
    removeLook(id: string) {
      update({ ...currentState.current, looks: currentState.current.looks.filter(look => look.id !== id) })
    },
    retry: () => update(currentState.current),
  }
}
