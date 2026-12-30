import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent, RefObject } from 'react'
import type { Point } from './catalog.ts'
import { insideRoom, patchObject, roomPoint } from './model.ts'
import type { Item, ObjectPatch, Room, RoomObject } from './model.ts'
import { hitsArtwork } from './roomArtworkBounds.ts'
import { flipAcrossSide, resizeFromCorner } from './roomGeometry.ts'
import type { Bounds, Corner, Side } from './roomGeometry.ts'

type Transform =
  { kind: 'resize'; handle: Corner; bounds: Bounds } |
  { kind: 'flip'; handle: Side; bounds: Bounds; item: Item; crossed: boolean }

type Gesture = {
  pointer: number
  target: HTMLElement
  initialClient: Point
  moved: boolean
} & (
  { kind: 'object'; object: RoomObject; initialPoint: Point; transform?: Transform } |
  { kind: 'inventory'; itemId: string }
)

type DragPreview =
  { kind: 'object'; object: RoomObject } |
  { kind: 'inventory'; itemId: string; point: Point; client: Point; inside: boolean }

type Props = {
  scene: RefObject<HTMLDivElement | null>
  room: Room
  catalogOpen: boolean
  select: (id: string | null) => void
  change: (id: string, patch: ObjectPatch) => void
  add: (itemId: string, point?: Point) => void
}

function clientPoint(event: PointerEvent<HTMLElement>): Point {
  return { x: event.clientX, y: event.clientY }
}

export function useRoomGesture({ scene, room, catalogOpen, select, change, add }: Props) {
  const active = useRef<Gesture | null>(null)
  const animation = useRef(0)
  const pending = useRef<DragPreview | null>(null)
  const [preview, setPreview] = useState<DragPreview | null>(null)

  useEffect(() => () => cancelAnimationFrame(animation.current), [])

  function getPoint(client: Point) {
    const rect = scene.current?.getBoundingClientRect()
    return rect?.width && rect.height ? roomPoint(client, rect) : null
  }

  function begin(event: PointerEvent<HTMLElement>) {
    if (active.current || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return
    const initialClient = clientPoint(event)
    const common = { pointer: event.pointerId, initialClient, moved: false }
    const card = event.target.closest<HTMLButtonElement>('[data-inventory-item]')
    if (catalogOpen && card?.dataset.inventoryItem && !card.disabled) {
      active.current = { ...common, target: card, kind: 'inventory', itemId: card.dataset.inventoryItem }
      card.setPointerCapture(event.pointerId)
      return
    }

    if (!scene.current?.contains(event.target) || event.target.closest('.room-floating-controls, .room-handle')) return
    const initialPoint = getPoint(initialClient)
    if (!initialPoint) return
    // Test the painted objects in browser stacking order, skipping transparent artwork.
    for (const element of document.elementsFromPoint(initialClient.x, initialClient.y)) {
      if (!(element instanceof HTMLButtonElement) || element.disabled || !scene.current.contains(element)) continue
      const object = room.objects.find(({ id }) => id === element.dataset.roomObject)
      if (!object || !hitsArtwork(object, element.querySelector('img'), initialPoint)) continue
      select(object.id)
      event.preventDefault()
      element.focus({ preventScroll: true })
      active.current = { ...common, target: scene.current, kind: 'object', object, initialPoint }
      scene.current.setPointerCapture(event.pointerId)
      return
    }
    select(null)
    scene.current.focus({ preventScroll: true })
  }

  function startTransform(event: PointerEvent<HTMLButtonElement>, object: RoomObject, bounds: Bounds, handle: Corner | Side) {
    if (active.current || !event.isPrimary || event.button !== 0) return
    const initialClient = clientPoint(event)
    const initialPoint = getPoint(initialClient)
    if (!initialPoint) return
    let transform: Transform
    if (handle === 'w' || handle === 'e') {
      if (object.kind !== 'item') return
      transform = { kind: 'flip', handle, item: object, bounds, crossed: false }
    } else {
      transform = { kind: 'resize', handle, bounds }
    }
    event.preventDefault()
    event.currentTarget.focus({ preventScroll: true })
    active.current = {
      pointer: event.pointerId, target: event.currentTarget, initialClient, moved: false,
      kind: 'object', object, initialPoint, transform,
    }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function calculate(gesture: Gesture, client: Point): DragPreview | null {
    const point = getPoint(client)
    if (!point) return null
    if (gesture.kind === 'inventory') {
      const hit = document.elementFromPoint(client.x, client.y)
      return {
        kind: 'inventory', itemId: gesture.itemId, point, client,
        inside: insideRoom(point) && Boolean(hit && scene.current?.contains(hit)),
      }
    }
    const { initialPoint, object, transform } = gesture
    const delta = { x: point.x - initialPoint.x, y: point.y - initialPoint.y }
    if (transform?.kind === 'resize') {
      return { kind: 'object', object: resizeFromCorner(object, transform.bounds, transform.handle, delta) }
    }
    if (transform?.kind === 'flip') {
      const marginPoint = getPoint({ x: client.x + 5, y: client.y })
      const margin = marginPoint ? marginPoint.x - point.x : 5
      transform.crossed = flipAcrossSide(transform.item, transform.bounds, transform.handle, delta, margin, transform.crossed)
      return { kind: 'object', object: patchObject(object, { flipped: transform.item.flipped !== transform.crossed }) }
    }
    return { kind: 'object', object: patchObject(object, { x: object.x + delta.x, y: object.y + delta.y }) }
  }

  function track(event: PointerEvent<HTMLElement>) {
    const gesture = active.current
    if (!gesture || gesture.pointer !== event.pointerId) return
    const client = clientPoint(event)
    if (!gesture.moved && Math.hypot(client.x - gesture.initialClient.x, client.y - gesture.initialClient.y) < 5) return
    gesture.moved = true
    pending.current = calculate(gesture, client)
    if (animation.current) return
    animation.current = requestAnimationFrame(() => {
      animation.current = 0
      if (active.current) setPreview(pending.current)
    })
  }

  const cancel = useCallback(() => {
    const gesture = active.current
    active.current = null
    if (animation.current) cancelAnimationFrame(animation.current)
    animation.current = 0
    pending.current = null
    setPreview(null)
    if (gesture?.target.hasPointerCapture(gesture.pointer)) gesture.target.releasePointerCapture(gesture.pointer)
    return Boolean(gesture)
  }, [])

  function finish(event: PointerEvent<HTMLElement>) {
    const gesture = active.current
    if (!gesture || gesture.pointer !== event.pointerId) return
    const client = clientPoint(event)
    const moved = gesture.moved || Math.hypot(client.x - gesture.initialClient.x, client.y - gesture.initialClient.y) >= 5
    const result = moved ? calculate(gesture, client) : null
    cancel()
    if (result?.kind === 'object') {
      const { id, x, y, scale } = result.object
      change(id, { x, y, scale, flipped: result.object.kind === 'item' ? result.object.flipped : undefined })
    }
    if (result?.kind === 'inventory' && result.inside) add(result.itemId, result.point)
    if (!moved && gesture.kind === 'inventory') {
      const hit = document.elementFromPoint(client.x, client.y)
      if (hit && gesture.target.contains(hit)) add(gesture.itemId)
    }
  }

  function interrupt(event: PointerEvent<HTMLElement>) {
    if (active.current?.pointer === event.pointerId) cancel()
  }

  function recoverCapture(event: PointerEvent<HTMLElement>) {
    const gesture = active.current
    if (!gesture || gesture.pointer !== event.pointerId) return
    if (gesture.kind === 'object' && event.pointerType === 'mouse' && (event.buttons & 1) && gesture.target.isConnected) {
      gesture.target.setPointerCapture(event.pointerId)
      return
    }
    cancel()
  }

  return {
    preview, cancel, startTransform,
    events: {
      onPointerDown: begin, onPointerMove: track, onPointerUp: finish,
      onPointerCancel: interrupt, onLostPointerCapture: recoverCapture,
    },
  }
}
