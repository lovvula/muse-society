import { memo } from 'react'
import type { CSSProperties } from 'react'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import type { Layer } from '../character/model.ts'
import { furnitureArtwork } from './artwork.ts'
import { findFurniture } from './catalog.ts'
import { apartment, avatarCenterOffsetY, avatarFrame } from './model.ts'
import type { RoomObject } from './model.ts'
import { objectDimensions } from './roomGeometry.ts'

export function roomObjectName(object: RoomObject) {
  return object.kind === 'avatar' ? 'Персонаж' : findFurniture(object.itemId)?.name ?? object.itemId
}

function objectStyle(object: RoomObject): CSSProperties {
  const rotation = object.kind === 'item' ? object.rotation : 0
  const centerY = object.kind === 'avatar' ? object.y + avatarCenterOffsetY * object.scale : object.y
  const { width, height } = objectDimensions(object)
  return {
    left: `${object.x / apartment.width * 100}%`,
    top: `${centerY / apartment.height * 100}%`,
    width: `${width * object.scale / apartment.width * 100}%`,
    height: `${height * object.scale / apartment.height * 100}%`,
    transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
  }
}

export const RoomObjectView = memo(function RoomObjectView({
  object, layers, selected = false, ghost = false,
}: {
  object: RoomObject
  layers: readonly Layer[]
  selected?: boolean
  ghost?: boolean
}) {
  if (object.kind === 'avatar' && !object.visible) return null
  const definition = object.kind === 'item' ? findFurniture(object.itemId) : undefined
  const asset = object.kind === 'item' && (ghost || object.lightsOn === false)
    ? definition?.unlitAsset ?? definition?.asset : definition?.asset
  const art = object.kind === 'avatar'
    ? <CharacterRenderer layers={layers} frame={avatarFrame} className="home-avatar" />
    : <img alt="" src={asset && furnitureArtwork(asset)} draggable={false}
        className={object.flipped ? 'room-flipped' : undefined} />

  if (ghost) return <div className="room-object room-drop-ghost" style={objectStyle(object)} aria-hidden="true">{art}</div>
  return (
    <button type="button" className="room-object" style={objectStyle(object)} data-room-object={object.id}
      aria-label={roomObjectName(object)} aria-pressed={selected}
      onDragStart={(event) => event.preventDefault()}>
      {art}
    </button>
  )
})
