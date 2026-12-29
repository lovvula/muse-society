import { useEffect, useRef, useState } from 'react'
import type { PointerEvent, RefObject } from 'react'
import type { Point } from './catalog.ts'
import { insideRoom, patchObject, roomPoint } from './model.ts'
import type { Room, RoomObject } from './model.ts'

type Gesture = {
  pointer: number
  target: HTMLButtonElement
  initialClient: Point
  moved: boolean
} & (
  { kind: 'object'; object: RoomObject; initialPoint: Point } |
  { kind: 'inventory'; itemId: string }
)

type DragPreview =
  { kind: 'object'; object: RoomObject } |
  { kind: 'inventory'; itemId: string; point: Point; client: Point; inside: boolean }

type Props = {
  scene: RefObject<HTMLDivElement | null>
  room: Room
  enabled: boolean
  select: (id: string) => void
  move: (id: string, point: Point) => void
  add: (itemId: string, point?: Point) => void
}

function clientPoint(event: PointerEvent<HTMLElement>): Point {
  return { x: event.clientX, y: event.clientY }
}

export function useRoomGesture({ scene, room, enabled, select, move, add }: Props) {
  const active = useRef<Gesture | null>(null)
  const animation = useRef(0)
  const pending = useRef<Point | null>(null)
  const [preview, setPreview] = useState<DragPreview | null>(null)

  useEffect(() => () => cancelAnimationFrame(animation.current), [])

  function getPoint(client: Point) {
    const rect = scene.current?.getBoundingClientRect()
    return rect?.width && rect.height ? roomPoint(client, rect) : null
  }

  function begin(event: PointerEvent<HTMLElement>) {
    if (!enabled || active.current || !event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return
    const target = event.target.closest<HTMLButtonElement>('[data-room-object], [data-inventory-item]')
    if (!target || target.disabled) return

    const initialClient = clientPoint(event)
    const common = { pointer: event.pointerId, target, initialClient, moved: false }
    if (target.dataset.inventoryItem) {
      active.current = { ...common, kind: 'inventory', itemId: target.dataset.inventoryItem }
    } else {
      const object = room.objects.find(({ id }) => id === target.dataset.roomObject)
      const initialPoint = getPoint(initialClient)
      if (!object || !initialPoint) return
      select(object.id)
      active.current = { ...common, kind: 'object', object, initialPoint }
    }
    target.setPointerCapture(event.pointerId)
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
    const { initialPoint, object } = gesture
    return {
      kind: 'object',
      object: patchObject(object, { x: object.x + point.x - initialPoint.x, y: object.y + point.y - initialPoint.y }),
    }
  }

  function track(event: PointerEvent<HTMLElement>) {
    const gesture = active.current
    if (!gesture || gesture.pointer !== event.pointerId) return
    const client = clientPoint(event)
    if (!gesture.moved && Math.hypot(client.x - gesture.initialClient.x, client.y - gesture.initialClient.y) < 5) return
    gesture.moved = true
    pending.current = client
    if (animation.current) return
    animation.current = requestAnimationFrame(() => {
      animation.current = 0
      if (active.current && pending.current) setPreview(calculate(active.current, pending.current))
    })
  }

  function cancel() {
    const gesture = active.current
    active.current = null
    if (animation.current) cancelAnimationFrame(animation.current)
    animation.current = 0
    pending.current = null
    setPreview(null)
    if (gesture?.target.hasPointerCapture(gesture.pointer)) gesture.target.releasePointerCapture(gesture.pointer)
    return Boolean(gesture)
  }

  function finish(event: PointerEvent<HTMLElement>) {
    const gesture = active.current
    if (!gesture || gesture.pointer !== event.pointerId) return
    const client = clientPoint(event)
    const moved = gesture.moved || Math.hypot(client.x - gesture.initialClient.x, client.y - gesture.initialClient.y) >= 5
    const result = moved ? calculate(gesture, client) : null
    cancel()
    if (result?.kind === 'object') {
      const { id, x, y } = result.object
      move(id, { x, y })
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

  return {
    preview, cancel,
    events: {
      onPointerDown: begin, onPointerMove: track, onPointerUp: finish,
      onPointerCancel: interrupt, onLostPointerCapture: interrupt,
    },
  }
}
