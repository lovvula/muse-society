import { useLayoutEffect, useRef, useState } from 'react'
import type { PointerEvent, ReactNode, RefObject } from 'react'
import type { Point } from './catalog.ts'
import { apartment } from './model.ts'
import type { RoomObject } from './model.ts'
import { useVisualBounds } from './roomArtworkBounds.ts'
import { clamp, corners, handlePoint, rotate, scenePoint, sides } from './roomGeometry.ts'
import type { Bounds, Corner, Side } from './roomGeometry.ts'

export type TransformStart = (
  event: PointerEvent<HTMLButtonElement>, object: RoomObject, bounds: Bounds, handle: Corner | Side,
) => void

const labels = {
  nw: 'Масштаб · верхний левый угол', ne: 'Масштаб · верхний правый угол',
  se: 'Масштаб · нижний правый угол', sw: 'Масштаб · нижний левый угол',
  w: 'Отразить · левый маркер', e: 'Отразить · правый маркер',
}
const resizeCursors = ['ew-resize', 'nwse-resize', 'ns-resize', 'nesw-resize']
const handleSize = 22

function panelPosition(field: Point, panel: Point, corners: Point[], handles: Point[]) {
  const gap = 8
  const padding = 6
  const space = handleSize / 2 + gap
  const left = Math.min(...corners.map(({ x }) => x), ...handles.map(({ x }) => x))
  const right = Math.max(...corners.map(({ x }) => x), ...handles.map(({ x }) => x))
  const top = Math.min(...corners.map(({ y }) => y), ...handles.map(({ y }) => y))
  const bottom = Math.max(...corners.map(({ y }) => y), ...handles.map(({ y }) => y))
  const x = (left + right - panel.x) / 2
  const y = (top + bottom - panel.y) / 2
  const limitX = (value: number) => clamp(value, padding, field.x - panel.x - padding)
  const limitY = (value: number) => clamp(value, padding, field.y - panel.y - padding)
  const preferred = [
    { x: limitX(x), y: top - space - panel.y }, { x: limitX(x), y: bottom + space },
    { x: right + space, y: limitY(y) }, { x: left - space - panel.x, y: limitY(y) },
  ]
  const valid = ({ x, y }: Point) => x >= padding && y >= padding
    && x + panel.x <= field.x - padding && y + panel.y <= field.y - padding
  const withoutHandles = ({ x, y }: Point) => handles.every((handle) =>
    handle.x + space <= x || handle.x - space >= x + panel.x
    || handle.y + space <= y || handle.y - space >= y + panel.y)
  const position = preferred.find((point) => valid(point) && withoutHandles(point))
  if (position) return position

  const xs = [limitX(x), padding, limitX(field.x), ...handles.flatMap((p) => [p.x + space, p.x - space - panel.x])]
  const ys = [limitY(y), padding, limitY(field.y), ...handles.flatMap((p) => [p.y + space, p.y - space - panel.y])]
  return xs.flatMap((x) => ys.map((y) => ({ x, y })))
    .filter((point) => valid(point) && withoutHandles(point))
    .sort((a, b) => Math.hypot(a.x - x, a.y - preferred[0].y) - Math.hypot(b.x - x, b.y - preferred[0].y))[0]
    ?? { x: limitX(x), y: field.y + gap }
}

export function RoomSelection({ object, scene, onTransform, children }: {
  object: RoomObject
  scene: RefObject<HTMLDivElement | null>
  onTransform: TransformStart
  children: ReactNode
}) {
  const panel = useRef<HTMLDivElement>(null)
  const [dimensions, setDimensions] = useState({ field: { x: 0, y: 0 }, panel: { x: 0, y: 0 } })
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  useLayoutEffect(() => {
    const field = scene.current
    const controls = panel.current
    if (!field || !controls) return
    setImage(Array.from(field.querySelectorAll<HTMLButtonElement>('[data-room-object]'))
      .find((button) => button.dataset.roomObject === object.id)?.querySelector('img') ?? null)
    function measure() {
      if (!field || !controls) return
      const { width, height } = field.getBoundingClientRect()
      const size = controls.getBoundingClientRect()
      setDimensions({ field: { x: width, y: height }, panel: { x: size.width, y: size.height } })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(field)
    observer.observe(controls)
    return () => observer.disconnect()
  }, [object.id, scene])

  const bounds = useVisualBounds(object, image)
  const { field } = dimensions
  const sx = field.x / apartment.width
  const sy = field.y / apartment.height
  const rotation = object.kind === 'item' ? object.rotation : 0
  const screen = (local: Point) => {
    const point = scenePoint(object, local)
    return { x: point.x * sx, y: point.y * sy }
  }
  const center = screen({ x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 })
  const width = (bounds.right - bounds.left) * object.scale * sx
  const height = (bounds.bottom - bounds.top) * object.scale * sy
  const visibleHandles = object.kind === 'item' ? [...corners, ...sides] : object.visible ? corners : []
  const handles = visibleHandles.map((handle) => {
    const left = handle.endsWith('w') ? 0 : 100
    const top = handle.length === 1 ? 50 : handle.startsWith('n') ? 0 : 100
    const offset = rotate({ x: (left / 100 - 0.5) * width, y: (top / 100 - 0.5) * height }, rotation)
    const angle = handle.length === 1 ? 0 : (handle === 'nw' || handle === 'se' ? 45 : -45)
    const cursor = resizeCursors[((Math.round((rotation + angle) / 45) % 4) + 4) % 4]
    return { handle, cursor, left, top, x: center.x + offset.x, y: center.y + offset.y }
  })
  const inset = handleSize / 2
  const reachable = handles.filter(({ x, y }) =>
    x + inset > 0 && x - inset < field.x && y + inset > 0 && y - inset < field.y)
  const position = panelPosition(field, dimensions.panel, corners.map((corner) => screen(handlePoint(bounds, corner))), reachable)
  const docked = position.y > field.y

  return (
    <>
      {(object.kind === 'item' || object.visible) && (
        <div className="room-selection-mask">
          <div className="room-selection" style={{
            left: center.x, top: center.y, width, height, transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
          }}>
            {handles.map(({ handle, left, top, cursor }) => (
              <button key={handle} type="button" className={`room-handle ${handle.length === 1 ? 'room-flip-handle' : ''}`}
                tabIndex={-1} aria-label={labels[handle]} data-room-handle={handle}
                style={{ left: `${left}%`, top: `${top}%`, cursor }}
                onPointerDown={(event) => onTransform(event, object, bounds, handle)} />
            ))}
          </div>
        </div>
      )}
      <div ref={panel} className={`room-floating-controls${object.kind === 'avatar' ? ' room-avatar-controls' : ''}${docked ? ' room-controls-docked' : ''}`}
        style={{ left: position.x, top: position.y, visibility: field.x ? undefined : 'hidden' }}>
        {children}
      </div>
    </>
  )
}
