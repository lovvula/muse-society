import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, KeyboardEvent, MouseEvent } from 'react'
import { Armchair, Check, Eye, EyeOff, House, Layers3, LocateFixed, PackagePlus, Redo2, Shirt, Undo2 } from 'lucide-react'
import type { Appearance } from '../character/catalog.ts'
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
import { RoomObjectView } from './RoomObjectView.tsx'
import { RoomSelection } from './RoomSelection.tsx'
import {
  addItem, apartment, avatarId, avatarWaistView, defaultAvatar, editObject, isFurnishing, itemAt, removeItem,
  returnAllFurnishings, shiftLayer,
} from './model.ts'
import type { ObjectPatch, RoomObject } from './model.ts'
import { useRoomGesture } from './useRoomGesture.ts'
import type { useRoomEditor } from './useRoomEditor.ts'
import './home.css'

const directions = {
  ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
}

const modes = [
  ['room', 'Комната', House], ['wardrobe', 'Гардероб', Shirt],
  ['interior', 'Интерьер', Armchair],
] as const
type Mode = typeof modes[number][0]

export function Home({ editor, layers, wardrobe, appearance }: {
  editor: ReturnType<typeof useRoomEditor>
  layers: readonly Layer[]
  wardrobe: ReturnType<typeof useWardrobe>
  appearance: Appearance
}) {
  const scene = useRef<HTMLDivElement>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [showLayers, setShowLayers] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [mode, setMode] = useState<Mode>('room')
  const [wardrobeLeft, setWardrobeLeft] = useState(false)
  const [category, setCategory] = useState<Category>('top')
  const catalogOpen = mode === 'interior'
  const { room, commit } = editor
  const selectedIndex = room.objects.findIndex(({ id }) => id === selectedId)
  const selected = room.objects[selectedIndex]
  const avatar = room.objects.find((object) => object.kind === 'avatar')

  function add(itemId: string, point?: Point) {
    const id = crypto.randomUUID()
    if (commit((current) => addItem(current, itemId, id, point))) setSelectedId(id)
  }

  function change(id: string, patch: ObjectPatch) {
    commit((current) => editObject(current, id, patch))
  }

  const gesture = useRoomGesture({ scene, room, catalogOpen, select: setSelectedId, add, change })
  const itemGhost = gesture.preview?.kind === 'inventory' ? gesture.preview : null
  const ghostDefinition = itemGhost && findFurniture(itemGhost.itemId)
  const objectPreview = gesture.preview?.kind === 'object' ? gesture.preview.object : null
  const selection = selected && displayObject(selected)
  const shortcut = mode === 'room' && selected?.kind === 'item' && findFurniture(selected.itemId)?.action
  const waistView = selection?.kind === 'avatar' && selection.scale >= avatarWaistView.scale

  function displayObject(object: RoomObject): RoomObject {
    const displayed = object.id === objectPreview?.id ? objectPreview : object
    return mode === 'wardrobe' && displayed.kind === 'avatar' && !displayed.visible
      ? { ...displayed, visible: true } : displayed
  }

  function collectFurniture() {
    gesture.cancel()
    if (!commit(returnAllFurnishings)) return
    if (selected && isFurnishing(selected)) setSelectedId(null)
    // The collect button becomes disabled. Keep keyboard shortcuts active in the room.
    scene.current?.focus({ preventScroll: true })
  }

  function selectFromKeyboard(event: MouseEvent<HTMLDivElement>) {
    if (event.detail !== 0 || !(event.target instanceof Element)) return
    const id = event.target.closest<HTMLElement>('[data-room-object]')?.dataset.roomObject
    if (id) setSelectedId(id)
  }

  function keyDown(event: KeyboardEvent<HTMLElement>) {
    if (!(event.target instanceof HTMLElement) || event.target.matches('input, textarea, select')) return
    const key = event.key.toLowerCase()
    if ((catalogOpen || scene.current?.contains(event.target))
      && (event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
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
    gesture.cancel()
    const step = event.shiftKey ? 20 : 4
    setSelectedId(id)
    change(id, { x: object.x + direction.x * step, y: object.y + direction.y * step })
  }

  function switchMode(next: Mode) {
    gesture.cancel()
    setShowLayers(false)
    if (next === 'wardrobe' && mode !== 'wardrobe') {
      setWardrobeLeft(Boolean(avatar && avatar.x > apartment.width / 2))
    }
    if (next !== 'wardrobe' && selectedId === avatarId && !avatar?.visible) setSelectedId(null)
    setMode(next)
  }

  useEffect(() => {
    function exit(event: globalThis.KeyboardEvent) {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const cancelled = gesture.cancel()
      if (selectedId || cancelled) {
        setSelectedId(null)
        scene.current?.focus({ preventScroll: true })
      } else if (showLayers) {
        setShowLayers(false)
      } else if (mode === 'wardrobe') {
        setMode('room')
      }
    }
    window.addEventListener('keydown', exit)
    return () => window.removeEventListener('keydown', exit)
  }, [gesture.cancel, mode, selectedId, showLayers])

  const actions: Partial<Record<FurnitureAction, () => void>> = {
    wardrobe: () => switchMode('wardrobe'),
    jewelry: () => {
      setCategory('jewelry')
      switchMode('wardrobe')
    },
  }
  const openShortcut = shortcut && actions[shortcut]

  return (
    <main className={`home-layout mode-${mode}${catalogOpen && collapsed ? ' inventory-collapsed' : ''}`}
      style={{ '--room-aspect': apartment.width / apartment.height } as CSSProperties}
      {...gesture.events} onKeyDown={keyDown}>
      <div className="home-stage">
        <h1 className="visually-hidden">Мои апартаменты</h1>
        <nav className="home-modes" aria-label="Режимы апартаментов">
          {modes.map(([id, label, Icon]) => (
            <RoomButton key={id} aria-pressed={mode === id} onAction={() => switchMode(id)}>
              <Icon size={17} strokeWidth={1.7} />{label}
            </RoomButton>
          ))}
        </nav>
        <div className={`room-scene${gesture.preview ? ' room-dragging' : ''}`}
          ref={scene} role="group" tabIndex={-1} aria-label="Игровая область апартаментов"
          onClick={selectFromKeyboard}>
          <div className="room-artwork">
            <img className="room-background" src={apartment.background} alt="" draggable={false} />
            {room.objects.map((object) => (
              <RoomObjectView key={object.id} layers={layers} object={displayObject(object)}
                selected={object.id === selectedId} />
            ))}
            {itemGhost?.inside && (
              <RoomObjectView layers={layers} ghost object={itemAt(itemGhost.itemId, 'drag-preview', itemGhost.point)} />
            )}
          </div>
          {selection && (
            <RoomSelection key={selection.id} object={selection} scene={scene} onTransform={gesture.startTransform}>
              <ObjectControls object={selection} index={selectedIndex} length={room.objects.length}
                onChange={(patch) => {
                  gesture.cancel()
                  change(selection.id, patch)
                }}
                onShift={(shift) => {
                  gesture.cancel()
                  commit((current) => shiftLayer(current, selection.id, shift))
                }}
                onRemove={() => {
                  gesture.cancel()
                  commit((current) => removeItem(current, selection.id))
                  setSelectedId(null)
                }}
                onDismiss={() => {
                  gesture.cancel()
                  setSelectedId(null)
                }}
                shortcut={selection.kind === 'avatar' ? (
                  <RoomButton className="home-tool avatar-framing" onAction={() => {
                    gesture.cancel()
                    const x = Math.max(340, Math.min(apartment.width - 340, selection.x))
                    change(avatarId, waistView ? { x, y: defaultAvatar.y, scale: defaultAvatar.scale } : { x, ...avatarWaistView })
                  }}>
                    {waistView ? 'В полный рост' : 'По пояс'}
                  </RoomButton>
                ) : openShortcut && (
                  <RoomButton className="home-tool" onAction={openShortcut}
                    title="Открыть гардероб" aria-label="Открыть гардероб">
                    <Shirt size={16} />
                  </RoomButton>
                )} />
            </RoomSelection>
          )}
        </div>
        {mode === 'wardrobe' && (
          <WardrobePanel wardrobe={wardrobe} appearance={appearance} category={category} selectCategory={setCategory}
            left={wardrobeLeft} close={() => switchMode('room')} />
        )}
        {catalogOpen && (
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
              <RoomButton className="round-button room-collect" onAction={collectFurniture}
                disabled={!room.objects.some(isFurnishing)} title="Вернуть все предметы из комнаты в инвентарь">
                <PackagePlus size={17} aria-hidden="true" /> Убрать всё в инвентарь
              </RoomButton>
            </div>
            {showLayers && (
              <div className="room-inspectors">
                <RoomLayers room={room} selectedId={selectedId} onSelect={setSelectedId}
                  onDismiss={() => setShowLayers(false)} />
              </div>
            )}
          </>
        )}
      </div>
      <div hidden={!catalogOpen}>
        <Inventory room={room} collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} onKeyboardAdd={add} />
      </div>
      {itemGhost && !itemGhost.inside && ghostDefinition && (
        <img className="inventory-drag-ghost" src={furnitureArtwork(ghostDefinition.thumbnail)} alt=""
          aria-hidden="true" style={{ left: itemGhost.client.x, top: itemGhost.client.y }} />
      )}
    </main>
  )
}
