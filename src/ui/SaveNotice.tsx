import { useEffect, useRef, useState } from 'react'
import { AlertCircle, CheckCircle2 } from 'lucide-react'
import './saveNotice.css'
import './panelActions.css'

export function useSaveNotice() {
  const sequence = useRef(0)
  const [notice, setNotice] = useState<{ id: number; success: boolean; text: string; leaving: boolean } | null>(null)
  useEffect(() => {
    if (!notice) return
    const id = notice.id
    const fade = window.setTimeout(() => setNotice(current => current?.id === id ? { ...current, leaving: true } : current), 3000)
    const hide = window.setTimeout(() => setNotice(current => current?.id === id ? null : current), 3300)
    return () => { window.clearTimeout(fade); window.clearTimeout(hide) }
  }, [notice?.id])
  return { notice, notify: (success: boolean, text = 'Все изменения сохранены') => {
    setNotice({ id: ++sequence.current, success, text: success ? text : 'Не удалось сохранить', leaving: false })
  } }
}

export function SaveNotice({ notice, className = '' }: { notice: ReturnType<typeof useSaveNotice>['notice']; className?: string }) {
  const Icon = notice?.success ? CheckCircle2 : AlertCircle
  return <p className={'save-notice-slot ' + className} role="status" aria-live="polite" aria-atomic="true">
    {notice && <span key={notice.id} className={'save-notice' + (notice.success ? '' : ' save-error') + (notice.leaving ? ' is-leaving' : '')}>
      <Icon size={14} aria-hidden="true" /><span>{notice.text}</span>
    </span>}
  </p>
}
