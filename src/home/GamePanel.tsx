import type { ReactNode } from 'react'
import { PanelHeader } from '../ui/CatalogUI.tsx'
import './gamePanel.css'

export function GamePanel({ title, left = false, className = '', close, children }: {
  title: string; left?: boolean; className?: string; close: () => void; children: ReactNode
}) {
  return <aside className={['game-panel', left ? 'panel-left' : '', className].join(' ')} aria-label={title}>
    <PanelHeader title={title} close={close} />
    {children}
  </aside>
}
