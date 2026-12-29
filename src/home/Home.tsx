import { useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react'
import { Check, Eye, EyeOff, House, Layers3, LocateFixed, Maximize, Minimize, Redo2, Undo2 } from 'lucide-react'
import type { Layer } from '../character/model.ts'
import { furnitureArtwork } from './artwork.ts'
import { findFurniture } from './catalog.ts'
import type { Point } from './catalog.ts'
import { Inventory } from './Inventory.tsx'
import { ObjectControls, RoomLayers } from './RoomControls.tsx'
import { RoomButton } from './RoomButton.tsx'
import { RoomObjectView, RoomSelection } from './RoomObjectView.tsx'
import { addItem, apartment, avatarId, defaultAvatar, editObject, itemAt, removeItem, shiftLayer } from './model.ts'
import { useRoomGesture } from './useRoomGesture.ts'
import type { useRoomEditor } from './useRoomEditor.ts'
import './home.css'

const directions = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
}

export function Home({ editor, layers }: { editor: ReturnType<typeof useRoomEditor>; layers: readonly Layer[] }) {
  const scene = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showLayers, setShowLayers] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [viewOnly, setViewOnly] = useState(false)
  const { room, commit } = editor
  const selectedIndex = room.objects.findIndex(({ id }) => id === selectedId)
  const selected = room.objects[selectedIndex]
  const avatar = room.objects.find((object) => object.kind === 'avatar')

  function add(itemId: string, point?: Point) {
    const id = crypto.randomUUID()
    if (commit((current) => addItem(current, itemId, id, point))) setSelectedId(id)
  }

  function move(id: string, point: Point) {
    commit((current) => editObject(current, id, point))
  }

  const gesture = useRoomGesture({ scene, room, enabled: !viewOnly, select: setSelectedId, add, move })
  const itemGhost = gesture.preview?.kind === 'inventory' ? gesture.preview : null
  const ghostDefinition = itemGhost && findFurniture(itemGhost.itemId)
  const objectPreview = gesture.preview?.kind === 'object' ? gesture.preview.object : null
  const selection = objectPreview ?? selected

  function selectFromKeyboard(event: MouseEvent<HTMLDivElement>) {
    if (viewOnly) return
    if (event.target === scene.current) {
      setSelectedId(null)
    } else if (event.detail === 0 && event.target instanceof Element) {
      const id = event.target.closest<HTMLElement>('[data-room-object]')?.dataset.roomObject
      if (id) setSelectedId(id)
    }
  }

  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      if (viewOnly) setViewOnly(false)
      else if (!gesture.cancel()) {
        if (showLayers) setShowLayers(false)
        else setSelectedId(null)
      }
      return
    }
    if (viewOnly || !(event.target instanceof HTMLElement) || event.target.matches('input, textarea, select')) return
    const key = event.key.toLowerCase()
    if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
      event.preventDefault()
      gesture.cancel()
      if (key === 'y' || event.shiftKey) editor.redo()
      else editor.undo()
      return
    }
    const id = event.target.dataset.roomObject
    const direction = directions[event.key as keyof typeof directions]
    if (!id || !direction) return
    const object = room.objects.find((entry) => entry.id === id)
    if (!object) return
    event.preventDefault()
    const step = event.shiftKey ? 20 : 4
    setSelectedId(id)
    move(id, { x: object.x + direction.x * step, y: object.y + direction.y * step })
  }

  function togglePreview() {
    gesture.cancel()
    setViewOnly(!viewOnly)
  }

  return (
    <main className={`home-layout${collapsed ? ' inventory-collapsed' : ''}${viewOnly ? ' room-preview' : ''}`}
      style={{ '--room-aspect': apartment.width / apartment.height } as CSSProperties}
      {...gesture.events} onKeyDown={keyDown}>
      <div className="home-stage">
        <div className={`room-scene${gesture.preview ? ' room-dragging' : ''}`}
          ref={scene} role="group" aria-label="Игровая область апартаментов"
          onClick={selectFromKeyboard}>
          <img className="room-background" src={apartment.background} alt="" draggable={false} />
          {room.objects.map((object) => (
            <RoomObjectView key={object.id} layers={layers} movable={!viewOnly}
              object={object.id === objectPreview?.id ? objectPreview : object}
              selected={object.id === selectedId} />
          ))}
          {itemGhost?.inside && (
            <RoomObjectView layers={layers} ghost object={itemAt(itemGhost.itemId, 'drag-preview', itemGhost.point)} />
          )}
          {!viewOnly && selection && <RoomSelection object={selection} />}
        </div>
        {viewOnly ? (
          <RoomButton className="home-title home-exit" onAction={togglePreview}>
            <Minimize size={18} /> К редактированию
          </RoomButton>
        ) : (
          <>
            <h1 className="home-title"><House size={21} strokeWidth={1.7} /> Мои апартаменты</h1>
            <div className="home-save">
              <span role="status" className={editor.saveStatus === 'error' ? 'save-error' : ''}>
                {editor.saveStatus === 'error' ? 'Сохранение недоступно'
                  : editor.saveStatus === 'saved' ? 'Сохранено' : ''}
              </span>
              <RoomButton className="primary-button" onAction={editor.save}
                aria-label="Сохранить интерьер"><Check size={17} /><span>Сохранить</span></RoomButton>
            </div>
            <div className="room-rail" role="group" aria-label="Редактирование комнаты">
              <RoomButton className="home-tool" title="Просмотр комнаты" aria-label="Просмотр комнаты"
                onAction={togglePreview}><Maximize size={19} /></RoomButton>
              <RoomButton className="home-tool" title="Слои комнаты" aria-label="Слои комнаты"
                aria-expanded={showLayers} aria-controls={showLayers ? 'room-layers' : undefined}
                onAction={() => setShowLayers(!showLayers)}><Layers3 size={19} /></RoomButton>
              <RoomButton className="home-tool" title={avatar?.visible ? 'Скрыть персонажа' : 'Показать персонажа'}
                aria-label={avatar?.visible ? 'Скрыть персонажа' : 'Показать персонажа'}
                onAction={() => commit((current) => editObject(current, avatarId, { visible: !avatar?.visible }))}>
                {avatar?.visible ? <Eye size={19} /> : <EyeOff size={19} />}
              </RoomButton>
              <RoomButton className="home-tool" title="Вернуть персонажа на исходную позицию"
                aria-label="Вернуть персонажа на исходную позицию"
                onAction={() => commit((current) => editObject(current, avatarId, {
                  x: defaultAvatar.x, y: defaultAvatar.y, scale: defaultAvatar.scale,
                }))}><LocateFixed size={19} /></RoomButton>
            </div>
            <div className="room-history">
              <RoomButton className="round-button" onAction={editor.undo} disabled={!editor.canUndo}
                aria-label="Отменить действие" title="Отменить действие"><Undo2 size={18} /></RoomButton>
              <RoomButton className="round-button" onAction={editor.redo} disabled={!editor.canRedo}
                aria-label="Повторить действие" title="Повторить действие"><Redo2 size={18} /></RoomButton>
            </div>
            {(showLayers || selected) && (
              <div className="room-inspectors">
                {showLayers && <RoomLayers room={room} selectedId={selectedId} onSelect={setSelectedId}
                  onDismiss={() => setShowLayers(false)} />}
                {selected && (
                  <ObjectControls key={selected.id} object={selected} index={selectedIndex} length={room.objects.length}
                    onChange={(patch) => commit((current) => editObject(current, selected.id, patch))}
                    onShift={(shift) => commit((current) => shiftLayer(current, selected.id, shift))}
                    onRemove={() => {
                      commit((current) => removeItem(current, selected.id))
                      setSelectedId(null)
                    }}
                    onDismiss={() => setSelectedId(null)} />
                )}
              </div>
            )}
          </>
        )}
      </div>
      <div hidden={viewOnly}>
        <Inventory room={room} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} onKeyboardAdd={add} />
      </div>
      {itemGhost && !itemGhost.inside && ghostDefinition && (
        <img className="inventory-drag-ghost" src={furnitureArtwork(ghostDefinition.thumbnail)} alt=""
          aria-hidden="true" style={{ left: itemGhost.client.x, top: itemGhost.client.y }} />
      )}
    </main>
  )
}
