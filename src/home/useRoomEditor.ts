import { useRef, useState } from 'react'
import { initialHistory, updateHistory } from './history.ts'
import type { RoomAction } from './history.ts'
import { defaultRoom } from './model.ts'
import type { Room } from './model.ts'
import { readRoom, writeRoom } from './progress.ts'

function load() {
  try {
    return readRoom(window.localStorage)
  } catch {
    return defaultRoom
  }
}

export function useRoomEditor() {
  const [history, setHistory] = useState(() => initialHistory(load()))
  const currentHistory = useRef(history)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle')

  function persist(room: Room) {
    try {
      writeRoom(window.localStorage, room)
      setSaveStatus('saved')
    } catch {
      setSaveStatus('error')
    }
  }

  function apply(action: RoomAction) {
    const previous = currentHistory.current
    const next = updateHistory(previous, action)
    if (next === previous) return false
    currentHistory.current = next
    setHistory(next)
    persist(next.current)
    return true
  }

  return {
    room: history.current,
    commit: (update: (room: Room) => Room) => apply({ type: 'commit', update }),
    undo: () => apply({ type: 'undo' }),
    redo: () => apply({ type: 'redo' }),
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    saveStatus,
    save: () => persist(currentHistory.current.current),
  }
}
