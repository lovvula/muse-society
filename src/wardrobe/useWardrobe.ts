import { useState } from 'react'
import type { Garment } from './catalog.ts'
import { changeOutfit, initialWardrobe, readWardrobe, toggleItem, writeWardrobe } from './model.ts'
import type { Outfit, Wardrobe } from './model.ts'

function load(inventory: ReadonlyMap<string, Garment>) {
  try {
    return readWardrobe(window.localStorage, inventory)
  } catch {
    return initialWardrobe
  }
}

export function useWardrobe(inventory: ReadonlyMap<string, Garment>) {
  const [state, setState] = useState(() => load(inventory))
  const [failed, setFailed] = useState(false)

  function update(next: Wardrobe) {
    setState(next)
    try {
      writeWardrobe(window.localStorage, next)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return {
    ...state, failed, inventory,
    wear: (outfit: Outfit) => update(changeOutfit(state, outfit)),
    toggle: (id: string) => update(changeOutfit(state, toggleItem(state.current, id, inventory))),
    saveLook(name: string) {
      const look = { id: crypto.randomUUID(), name: name.trim(), outfit: state.current }
      update({ ...state, looks: [look, ...state.looks] })
    },
    removeLook(id: string) {
      update({ ...state, looks: state.looks.filter(look => look.id !== id) })
    },
    retry: () => update(state),
  }
}
