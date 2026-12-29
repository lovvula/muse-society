import { useState } from 'react'
import { changeOutfit, initialWardrobe, readWardrobe, writeWardrobe } from './model.ts'
import type { Outfit, Wardrobe } from './model.ts'

function load() {
  try {
    return readWardrobe(window.localStorage)
  } catch {
    return initialWardrobe
  }
}

export function useWardrobe() {
  const [state, setState] = useState(load)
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
    ...state, failed,
    wear: (outfit: Outfit) => update(changeOutfit(state, outfit)),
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
