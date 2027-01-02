import { useRef } from 'react'
import type { ComponentProps, ComponentType, ReactNode, Ref, SVGProps } from 'react'
import { Check, ChevronDown, Search, X } from 'lucide-react'
import { RoomButton } from '../home/RoomButton.tsx'
import './catalogUI.css'
import './panelActions.css'

export function PanelHeader({ title, close }: { title: string; close: () => void }) {
  return <header className="game-panel-header"><h2>{title}</h2><RoomButton className="panel-close" onAction={close} aria-label={'Закрыть ' + title.toLowerCase()}><X aria-hidden="true" /></RoomButton></header>
}
export function PanelNavigation({ label, children }: { label: string; children: ReactNode }) {
  return <nav className="panel-navigation" aria-label={label}>{children}</nav>
}
export function PanelSearch({ value, onChange, label, placeholder = label }: { value: string; onChange: (value: string) => void; label: string; placeholder?: string }) {
  return <div className="panel-search"><Search aria-hidden="true" /><input type="search" value={value} aria-label={label} placeholder={placeholder} onChange={event => onChange(event.target.value)} />
    {value && <RoomButton className="panel-search-clear" aria-label="Очистить поиск" onAction={() => onChange('')}><X aria-hidden="true" /></RoomButton>}
  </div>
}
export function CategoryFilters<T extends string>({ options, value, onChange, label }: {
  options: readonly { id: T; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>>; marked?: boolean }[]; value: T; onChange: (id: T) => void; label: string
}) {
  const menu = useRef<HTMLDetailsElement>(null)
  const selected = options.find(option => option.id === value) ?? options[0]
  function choose(id: T) { onChange(id); if (menu.current) menu.current.open = false }
  function buttons() { return options.map(({ id, label: text, Icon, marked }) =>
    <RoomButton key={id} className="panel-filter" aria-pressed={value === id} title={marked ? 'Есть надетые вещи' : undefined} onAction={() => choose(id)}><Icon aria-hidden="true" /><span>{text}</span>{marked && <Check className="panel-filter-check" aria-hidden="true" />}</RoomButton>) }
  return <div className="panel-filter-control" role="group" aria-label={label}>
    <div className="panel-filters">{buttons()}</div>
    {selected && <details className="panel-filter-menu" ref={menu} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false }} onKeyDown={event => {
      if (event.key === 'Escape' && event.currentTarget.open) { event.preventDefault(); event.stopPropagation(); event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus({ preventScroll: true }) }
    }}>
      <summary role="button" aria-label={label + ': ' + selected.label}><selected.Icon aria-hidden="true" /><span>{selected.label}</span>{selected.marked && <Check aria-hidden="true" />}<ChevronDown className="panel-filter-chevron" aria-hidden="true" /></summary>
      <div className="panel-filter-options">{buttons()}</div>
    </details>}
  </div>
}
export function CatalogViewport({ children, label, ref, className = '' }: { children: ReactNode; label: string; ref?: Ref<HTMLDivElement>; className?: string }) {
  return <div className={'panel-catalog ' + className} ref={ref} role="region" aria-label={label} tabIndex={0}>{children}</div>
}
export function CatalogCard({ name, media, selected = false, badge, description, className = '', ...props }: ComponentProps<'button'> & {
  name: string; media: ReactNode; selected?: boolean; badge?: ReactNode; description?: ReactNode
}) {
  return <button type="button" className={'panel-card ' + className} data-selected={selected} {...props}>
    <span className="panel-card-art">{media}</span><span className="panel-card-name">{name}</span>{description && <span className="panel-card-description">{description}</span>}
    {badge && <span className="panel-card-badge">{badge}</span>}{selected && <span className="panel-card-check"><Check aria-hidden="true" /></span>}
  </button>
}
export function PanelFooter({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <footer className={'panel-controls ' + className}>{children}</footer>
}
export function PanelAction({ variant = 'primary', className = '', ...props }: ComponentProps<typeof RoomButton> & { variant?: 'primary' | 'secondary' }) {
  return <RoomButton className={'panel-save-' + variant + ' ' + className} {...props} />
}
