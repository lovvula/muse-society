import { memo } from 'react'
import type { CSSProperties } from 'react'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import type { Layer } from '../character/model.ts'
import { furnitureArtwork } from './artwork.ts'
import { findFurniture } from './catalog.ts'
import { apartment, avatarDimensions, avatarFrame } from './model.ts'
import type { RoomObject } from './model.ts'

export function roomObjectName(object: RoomObject) {
  return object.kind === 'avatar' ? 'Персонаж' : findFurniture(object.itemId)?.name ?? object.itemId
}

function objectStyle(object: RoomObject): CSSProperties {
  const dimensions = object.kind === 'avatar' ? avatarDimensions : findFurniture(object.itemId)
  const rotation = object.kind === 'item' ? object.rotation : 0
  const { width, height } = dimensions ?? { width: 100, height: 100 }
  return {
    left: `${object.x / apartment.width * 100}%`,
    top: `${object.y / apartment.height * 100}%`,
    width: `${width * object.scale / apartment.width * 100}%`,
    height: `${height * object.scale / apartment.height * 100}%`,
    transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
  }
}

export function RoomSelection({ object }: { object: RoomObject }) {
  if (object.kind === 'avatar' && !object.visible) return null
  return <div className="room-selection" style={objectStyle(object)} aria-hidden="true" />
}

export const RoomObjectView = memo(function RoomObjectView({
  object, layers, selected = false, movable = true, ghost = false, activate,
}: {
  object: RoomObject
  layers: readonly Layer[]
  selected?: boolean
  movable?: boolean
  ghost?: boolean
  activate?: () => void
}) {
  if (object.kind === 'avatar' && !object.visible) return null
  const definition = object.kind === 'item' ? findFurniture(object.itemId) : undefined
  const art = object.kind === 'avatar'
    ? <CharacterRenderer layers={layers} frame={avatarFrame} className="home-avatar" />
    : <img alt="" src={definition && furnitureArtwork(definition.asset)} draggable={false}
        className={object.flipped ? 'room-flipped' : undefined} />

  if (ghost) return <div className="room-object room-drop-ghost" style={objectStyle(object)} aria-hidden="true">{art}</div>
  return (
    <button type="button" className="room-object" style={objectStyle(object)} data-room-object={object.id}
      aria-label={roomObjectName(object)} aria-pressed={movable ? selected : undefined}
      disabled={!movable && !activate} onClick={activate}>
      {art}
    </button>
  )
})
