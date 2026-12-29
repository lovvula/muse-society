import { useRef } from 'react'
import type { ComponentProps } from 'react'

type Props = Omit<ComponentProps<'button'>, 'onClick'> & {
  onAction: (button: HTMLButtonElement) => void
}

export function RoomButton({ onAction, ...props }: Props) {
  const start = useRef<{ id: number; x: number; y: number } | null>(null)
  const touchActionTime = useRef<number | null>(null)

  return (
    <button type="button" {...props}
      onPointerDown={(event) => {
        touchActionTime.current = null
        start.current = event.pointerType === 'touch' && event.isPrimary
          ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
      }}
      onPointerCancel={() => { start.current = null }}
      onPointerUp={(event) => {
        const touch = start.current
        start.current = null
        if (!touch || touch.id !== event.pointerId || Math.hypot(event.clientX - touch.x, event.clientY - touch.y) > 10) return
        const hit = document.elementFromPoint(event.clientX, event.clientY)
        if (!hit || !event.currentTarget.contains(hit)) return
        // A browser can suppress the click after a drag. A completed touch still activates the control.
        touchActionTime.current = event.timeStamp
        onAction(event.currentTarget)
      }}
      onClick={(event) => {
        const handled = touchActionTime.current
        touchActionTime.current = null
        if (event.detail > 0 && handled !== null && event.timeStamp - handled < 650) return
        onAction(event.currentTarget)
      }}
    />
  )
}
