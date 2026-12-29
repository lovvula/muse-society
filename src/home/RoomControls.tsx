import { useState } from 'react'
import { ArrowDown, ArrowUp, BringToFront, Eye, EyeOff, FlipHorizontal2, PackageMinus, SendToBack, X } from 'lucide-react'
import { findFurniture } from './catalog.ts'
import { avatarScale } from './model.ts'
import type { LayerShift, ObjectPatch, Room, RoomObject } from './model.ts'
import { RoomButton } from './RoomButton.tsx'
import { roomObjectName } from './RoomObjectView.tsx'

function NumberControl({
  label, value, min, max, step, commit,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  commit: (value: number) => void
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="room-number">
      <span>{label}</span>
      <input type="number" value={draft ?? value} min={min} max={max} step={step} onChange={(event) => {
        setDraft(event.currentTarget.value)
      }} onBlur={(event) => {
        const next = event.currentTarget.valueAsNumber
        if (draft !== null && Number.isFinite(next)) commit(Math.min(max, Math.max(min, next)))
        setDraft(null)
      }} onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
        if (event.key === 'Escape') {
          event.stopPropagation()
          setDraft(null)
        }
      }} />
    </label>
  )
}

export function ObjectControls({
  object, index, length, onChange, onShift, onRemove, onDismiss,
}: {
  object: RoomObject
  index: number
  length: number
  onChange: (patch: ObjectPatch) => void
  onShift: (shift: LayerShift) => void
  onRemove: () => void
  onDismiss: () => void
}) {
  const scale = object.kind === 'avatar' ? avatarScale : findFurniture(object.itemId)?.scale ?? avatarScale
  return (
    <section className="object-controls" aria-label="Инструменты выбранного объекта">
      <header>
        <h2>{roomObjectName(object)}</h2>
        <RoomButton className="home-tool" onAction={onDismiss} title="Снять выделение" aria-label="Снять выделение">
          <X size={15} />
        </RoomButton>
      </header>
      <div className="object-values">
        <NumberControl label="Масштаб, %" value={Math.round(object.scale * 100)}
          min={Math.round(scale.min * 100)} max={Math.round(scale.max * 100)} step={1}
          commit={(value) => onChange({ scale: value / 100 })} />
        {object.kind === 'item' && (
          <NumberControl label="Поворот, °" value={object.rotation} min={-180} max={180} step={1}
            commit={(rotation) => onChange({ rotation })} />
        )}
      </div>
      <div className="object-actions" role="group" aria-label="Порядок слоёв и действия с объектом">
        <RoomButton className="home-tool" title="На задний план" aria-label="На задний план"
          disabled={index === 0} onAction={() => onShift('back')}><SendToBack size={17} /></RoomButton>
        <RoomButton className="home-tool" title="На слой назад" aria-label="На слой назад"
          disabled={index === 0} onAction={() => onShift('backward')}><ArrowDown size={16} /></RoomButton>
        <RoomButton className="home-tool" title="На слой вперёд" aria-label="На слой вперёд"
          disabled={index === length - 1} onAction={() => onShift('forward')}><ArrowUp size={16} /></RoomButton>
        <RoomButton className="home-tool" title="На передний план" aria-label="На передний план"
          disabled={index === length - 1} onAction={() => onShift('front')}><BringToFront size={17} /></RoomButton>
        {object.kind === 'item' && (
          <>
            <RoomButton className="home-tool" aria-pressed={object.flipped} title="Отразить горизонтально"
              aria-label="Отразить горизонтально" onAction={() => onChange({ flipped: !object.flipped })}>
              <FlipHorizontal2 size={17} />
            </RoomButton>
            <RoomButton className="home-tool" title="Вернуть в инвентарь" aria-label="Вернуть в инвентарь"
              onAction={onRemove}><PackageMinus size={17} /></RoomButton>
          </>
        )}
      </div>
    </section>
  )
}

export function RoomLayers({
  room, selectedId, onSelect, onDismiss,
}: {
  room: Room
  selectedId: string | null
  onSelect: (id: string) => void
  onDismiss: () => void
}) {
  const counts = new Map<string, number>()
  const rows = room.objects.map((object) => {
    const name = roomObjectName(object)
    if (object.kind === 'avatar') return { object, label: object.visible ? name : `${name} (скрыт)` }
    const count = (counts.get(object.itemId) ?? 0) + 1
    counts.set(object.itemId, count)
    return { object, label: `${name} · ${count}` }
  }).reverse()

  return (
    <section className="room-layers" id="room-layers" aria-label="Слои комнаты">
      <header>
        <h2>Слои комнаты</h2>
        <RoomButton className="home-tool" aria-label="Закрыть список слоёв" onAction={onDismiss}><X size={15} /></RoomButton>
      </header>
      <div className="room-layer-rows">
        {rows.map(({ object, label }) => (
          <RoomButton key={object.id} aria-pressed={object.id === selectedId} onAction={() => onSelect(object.id)}>
            {object.kind === 'avatar' && !object.visible ? <EyeOff size={14} /> : <Eye size={14} />}
            {label}
          </RoomButton>
        ))}
      </div>
    </section>
  )
}
