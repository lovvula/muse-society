import { useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Armchair, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Frame, Grid2X2, LampFloor, PackageOpen, Search, Sprout, SwatchBook, Wallpaper, X } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { furnitureArtwork } from './artwork.ts'
import { categories, filterFurniture } from './catalog.ts'
import type { Category } from './catalog.ts'
import { inventoryCounts } from './model.ts'
import type { Room } from './model.ts'
import { RoomButton } from './RoomButton.tsx'

const icons: Record<Category, LucideIcon> = {
  all: Grid2X2, furniture: Armchair, decor: Frame, lighting: LampFloor,
  textiles: SwatchBook, finishes: Wallpaper, plants: Sprout,
}

export function Inventory({
  room, collapsed, onToggle, onKeyboardAdd,
}: {
  room: Room
  collapsed: boolean
  onToggle: () => void
  onKeyboardAdd: (itemId: string) => void
}) {
  const [category, setCategory] = useState<Category>('all')
  const [query, setQuery] = useState('')
  const shelf = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const available = inventoryCounts(room)
  const results = filterFurniture(category, query)

  function changeSearch(event: ChangeEvent<HTMLInputElement>) {
    setQuery(event.target.value)
    shelf.current?.scrollTo({ left: 0 })
  }

  return (
    <section className="home-inventory" aria-labelledby="inventory-title">
      <header className="inventory-header">
        <h2 id="inventory-title"><PackageOpen size={19} /> Инвентарь</h2>
        {!collapsed && results.some(({ temporary }) => temporary) &&
          <span className="inventory-placeholder">Временная графика</span>}
        {!collapsed && (
          <div className="inventory-search">
            <Search size={16} aria-hidden="true" />
            <input type="search" value={query} aria-label="Поиск по названию" placeholder="Поиск предметов"
              onChange={changeSearch} />
            {query && <RoomButton aria-label="Очистить поиск" onAction={() => setQuery('')}><X size={14} /></RoomButton>}
          </div>
        )}
        <RoomButton className="icon-button inventory-toggle" onAction={onToggle} aria-expanded={!collapsed}
          aria-label={collapsed ? 'Развернуть инвентарь' : 'Свернуть инвентарь'}
          aria-controls="inventory-content">
          {collapsed ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
          <span>{collapsed ? 'Развернуть' : 'Свернуть'}</span>
        </RoomButton>
      </header>
      <div id="inventory-content" hidden={collapsed}>
        <div className="inventory-categories" ref={strip} aria-label="Категории предметов" role="group">
          {categories.map(([id, label]) => {
            const Icon = icons[id]
            return (
              <RoomButton key={id} aria-pressed={category === id}
                onAction={(button) => {
                  setCategory(id)
                  shelf.current?.scrollTo({ left: 0 })
                  if (strip.current && strip.current.scrollWidth > strip.current.clientWidth) {
                    button.scrollIntoView({ block: 'nearest', inline: 'nearest' })
                  }
                }}>
                <Icon size={17} strokeWidth={1.7} />{label}
              </RoomButton>
            )
          })}
        </div>
        {results.length ? (
          <div className="inventory-shelf">
            <RoomButton className="inventory-scroll" aria-label="Предыдущие предметы"
              onAction={() => shelf.current?.scrollBy({ left: -310, behavior: 'smooth' })}><ChevronLeft size={17} /></RoomButton>
            <div className="inventory-items" ref={shelf}>
              {results.map((item) => {
                const remaining = item.quantity - (available.get(item.id) ?? 0)
                return (
                  <button type="button" className="inventory-card" key={item.id} data-inventory-item={item.id}
                    disabled={remaining === 0} aria-label={`Добавить: ${item.name}`}
                    title={remaining ? `${item.name} · доступно ${remaining}` : `${item.name} · все экземпляры размещены`}
                    onClick={(event) => { if (event.detail === 0) onKeyboardAdd(item.id) }}>
                    <span className="inventory-thumb"><img src={furnitureArtwork(item.thumbnail)} alt="" draggable={false} /></span>
                    <span className="inventory-name">{item.name}</span>
                    <span className="inventory-quantity" aria-label={`Доступно ${remaining}`}>{remaining}</span>
                  </button>
                )
              })}
            </div>
            <RoomButton className="inventory-scroll" aria-label="Следующие предметы"
              onAction={() => shelf.current?.scrollBy({ left: 310, behavior: 'smooth' })}><ChevronRight size={17} /></RoomButton>
          </div>
        ) : <p className="inventory-empty">{query.trim() ? 'Предметы с таким названием не найдены.' : 'В этой категории пока нет предметов.'}</p>}
      </div>
    </section>
  )
}
