import { useRef, useState } from 'react'
import { initialHistory, updateHistory } from './history.ts'
import type { RoomAction } from './history.ts'
import { defaultRoom } from './model.ts'
import type { Room } from './model.ts'
import { readRoom, writeRoom } from './progress.ts'

type RoomStorage = Pick<Storage, 'getItem' | 'setItem'>

function load(storage?: RoomStorage) {
  try {
    return readRoom(storage ?? window.localStorage)
  } catch {
    return defaultRoom
  }
}

export function useRoomEditor(storage?: RoomStorage) {
  const [history, setHistory] = useState(() => initialHistory(load(storage)))
  const currentHistory = useRef(history)
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  function persist(room: Room) {
    setSaveStatus('saving')
    try {
      writeRoom(storage ?? window.localStorage, room)
      setSaveStatus('saved')
      return true
    } catch {
      setSaveStatus('error')
      return false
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
