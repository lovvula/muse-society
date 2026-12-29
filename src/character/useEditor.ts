import { useState } from 'react'
import type { Appearance, GroupId } from './catalog.ts'
import { groupIds } from './catalog.ts'
import { defaultAppearance, readProgress, selectChoice, writeProgress } from './progress.ts'

type History = { past: Appearance[]; current: Appearance; future: Appearance[] }

function loadAppearance(legacyAccessory?: string) {
  try {
    return readProgress(window.localStorage, legacyAccessory)
  } catch {
    return { ...defaultAppearance }
  }
}

export function useEditor(legacyAccessory?: string) {
  const [history, setHistory] = useState<History>(() => ({ past: [], current: loadAppearance(legacyAccessory), future: [] }))
  const [saved, setSaved] = useState(history.current)
  const [status, setStatus] = useState<'idle' | 'saved' | 'error'>('idle')

  function choose(id: GroupId, value: string) {
    setStatus('idle')
    setHistory(({ past, current, future }) => {
      const next = selectChoice(current, id, value)
      return next === current
        ? { past, current, future }
        : { past: [...past, current], current: next, future: [] }
    })
  }

  function undo() {
    setStatus('idle')
    setHistory(({ past, current, future }) => {
      const previous = past.at(-1)
      return previous
        ? { past: past.slice(0, -1), current: previous, future: [current, ...future] }
        : { past, current, future }
    })
  }

  function redo() {
    setStatus('idle')
    setHistory(({ past, current, future }) => {
      const next = future[0]
      return next
        ? { past: [...past, current], current: next, future: future.slice(1) }
        : { past, current, future }
    })
  }

  function save() {
    try {
      writeProgress(window.localStorage, history.current)
      setSaved(history.current)
      setStatus('saved')
    } catch {
      setStatus('error')
    }
  }

  return {
    appearance: history.current,
    choose, undo, redo, save, status,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    dirty: groupIds.some((id) => saved[id] !== history.current[id]),
  }
}
