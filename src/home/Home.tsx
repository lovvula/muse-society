import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react'
import { Armchair, Camera, Check, Eye, EyeOff, House, Layers3, LocateFixed, Minimize, Redo2, Shirt, Undo2 } from 'lucide-react'
import type { Layer } from '../character/model.ts'
import { WardrobePanel } from '../wardrobe/WardrobePanel.tsx'
import type { Category } from '../wardrobe/catalog.ts'
import type { useWardrobe } from '../wardrobe/useWardrobe.ts'
import { furnitureArtwork } from './artwork.ts'
import { findFurniture } from './catalog.ts'
import type { FurnitureAction, Point } from './catalog.ts'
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

const modes = [
  ['room', 'Комната', House], ['wardrobe', 'Гардероб', Shirt],
  ['interior', 'Интерьер', Armchair], ['photo', 'Фото', Camera],
] as const
type Mode = typeof modes[number][0]

export function Home({ editor, layers, wardrobe, appearance }: {
  editor: ReturnType<typeof useRoomEditor>
  layers: readonly Layer[]
  wardrobe: ReturnType<typeof useWardrobe>
  appearance: readonly Layer[]
}) {
  const scene = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showLayers, setShowLayers] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [mode, setMode] = useState<Mode>('room')
  const [category, setCategory] = useState<Category>('top')
  const editing = mode === 'interior'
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

  const gesture = useRoomGesture({ scene, room, enabled: editing, select: setSelectedId, add, move })
  const itemGhost = gesture.preview?.kind === 'inventory' ? gesture.preview : null
  const ghostDefinition = itemGhost && findFurniture(itemGhost.itemId)
  const objectPreview = gesture.preview?.kind === 'object' ? gesture.preview.object : null
  const selection = objectPreview ?? selected

  function selectFromKeyboard(event: MouseEvent<HTMLDivElement>) {
    if (!editing) return
    if (event.target === scene.current) {
      setSelectedId(null)
    } else if (event.detail === 0 && event.target instanceof Element) {
      const id = event.target.closest<HTMLElement>('[data-room-object]')?.dataset.roomObject
      if (id) setSelectedId(id)
    }
  }

  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key === 'Escape') {
      if (editing && !gesture.cancel()) {
        if (showLayers) setShowLayers(false)
        else setSelectedId(null)
      }
      return
    }
    if (!editing || !(event.target instanceof HTMLElement) || event.target.matches('input, textarea, select')) return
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

  function switchMode(next: Mode) {
    gesture.cancel()
    setShowLayers(false)
    setSelectedId(null)
    setMode(next)
  }

  useEffect(() => {
    if (mode !== 'photo' && mode !== 'wardrobe') return
    function exit(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented) setMode('room')
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [mode])

  const actions: Partial<Record<FurnitureAction, () => void>> = {
    wardrobe: () => switchMode('wardrobe'),
    jewelry: () => {
      setCategory('jewelry')
      switchMode('wardrobe')
    },
    look: () => switchMode('photo'),
    photo: () => switchMode('photo'),
  }

  return (
    <main className={`home-layout mode-${mode}${editing && collapsed ? ' inventory-collapsed' : ''}`}
      style={{ '--room-aspect': apartment.width / apartment.height } as CSSProperties}
      {...gesture.events} onKeyDown={keyDown}>
      <div className="home-stage">
        <h1 className="visually-hidden">Мои апартаменты</h1>
        {mode !== 'photo' && (
          <nav className="home-modes" aria-label="Режимы апартаментов">
            {modes.map(([id, label, Icon]) => (
              <RoomButton key={id} aria-pressed={mode === id} onAction={() => switchMode(id)}>
                <Icon size={17} strokeWidth={1.7} />{label}
              </RoomButton>
            ))}
          </nav>
        )}
        <div className={`room-scene${gesture.preview ? ' room-dragging' : ''}`}
          ref={scene} role="group" aria-label="Игровая область апартаментов"
          onClick={selectFromKeyboard}>
          <img className="room-background" src={apartment.background} alt="" draggable={false} />
          {room.objects.map((object) => {
            const action = mode === 'room' && object.kind === 'item' && findFurniture(object.itemId)?.action
            if (mode === 'wardrobe' && object.kind === 'avatar') return null
            return (
              <RoomObjectView key={object.id} layers={layers} movable={editing}
                activate={action ? actions[action] : undefined}
                object={object.id === objectPreview?.id ? objectPreview : object}
                selected={object.id === selectedId} />
            )
          })}
          {mode === 'wardrobe' && avatar && (
            <RoomObjectView layers={layers} movable={false} object={{ ...avatar, visible: true }} />
          )}
          {itemGhost?.inside && (
            <RoomObjectView layers={layers} ghost object={itemAt(itemGhost.itemId, 'drag-preview', itemGhost.point)} />
          )}
          {editing && selection && <RoomSelection object={selection} />}
        </div>
        {mode === 'wardrobe' && (
          <WardrobePanel wardrobe={wardrobe} appearance={appearance} category={category} selectCategory={setCategory}
            left={Boolean(avatar && avatar.x > apartment.width / 2)} close={() => switchMode('room')} />
        )}
        {mode === 'photo' && (
          <RoomButton className="home-exit" onAction={() => switchMode('room')}>
            <Minimize size={16} /> В комнату
          </RoomButton>
        )}
        {editing && (
          <>
            <div className="home-save">
              <span role="status" className={editor.saveStatus === 'error' ? 'save-error' : ''}>
                {editor.saveStatus === 'error' ? 'Сохранение недоступно'
                  : editor.saveStatus === 'saved' ? 'Сохранено' : ''}
              </span>
              <RoomButton className="primary-button" onAction={editor.save}
                aria-label="Сохранить интерьер"><Check size={17} /><span>Сохранить</span></RoomButton>
            </div>
            <div className="room-rail" role="group" aria-label="Редактирование комнаты">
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
      <div hidden={!editing}>
        <Inventory room={room} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} onKeyboardAdd={add} />
      </div>
      {itemGhost && !itemGhost.inside && ghostDefinition && (
        <img className="inventory-drag-ghost" src={furnitureArtwork(ghostDefinition.thumbnail)} alt=""
          aria-hidden="true" style={{ left: itemGhost.client.x, top: itemGhost.client.y }} />
      )}
    </main>
  )
}
