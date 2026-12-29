import type { Room } from './model.ts'

export type RoomHistory = { past: readonly Room[]; current: Room; future: readonly Room[] }
export type RoomAction = { type: 'commit'; update: (room: Room) => Room } | { type: 'undo' | 'redo' }

export function initialHistory(current: Room): RoomHistory {
  return { past: [], current, future: [] }
}

export function updateHistory(history: RoomHistory, action: RoomAction): RoomHistory {
  const { past, current, future } = history
  if (action.type === 'commit') {
    const next = action.update(current)
    return next === current ? history : { past: [...past.slice(-79), current], current: next, future: [] }
  }
  if (action.type === 'undo') {
    const previous = past.at(-1)
    return previous ? { past: past.slice(0, -1), current: previous, future: [current, ...future] } : history
  }
  const next = future[0]
  return next ? { past: [...past, current], current: next, future: future.slice(1) } : history
}
