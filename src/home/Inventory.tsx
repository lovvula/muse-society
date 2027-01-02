import { useId, useRef, useState } from 'react'
import { Armchair, Frame, Grid2X2, LampFloor, PackageOpen, Sprout, SwatchBook, Wallpaper } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { CatalogCard, CatalogViewport, CategoryFilters, PanelNavigation, PanelSearch } from '../ui/CatalogUI.tsx'
import { furnitureArtwork } from './artwork.ts'
import { categories, filterFurniture } from './catalog.ts'
import type { Category } from './catalog.ts'
import { inventoryCounts } from './model.ts'
import type { Room } from './model.ts'

const icons: Record<Category, LucideIcon> = {
  all: Grid2X2, furniture: Armchair, decor: Frame, lighting: LampFloor,
  textiles: SwatchBook, finishes: Wallpaper, plants: Sprout,
}
export function Inventory({ room, onKeyboardAdd, onPointerAdd }: {
  room: Room; onKeyboardAdd: (itemId: string) => void; onPointerAdd?: (itemId: string) => void
}) {
  const [category, setCategory] = useState<Category>('all')
  const [query, setQuery] = useState('')
  const shelf = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const available = inventoryCounts(room)
  const results = filterFurniture(category, query)
  const resetScroll = () => shelf.current?.scrollTo({ top: 0 })
  return <section className="panel-catalog-section" aria-labelledby={titleId}>
    <PanelNavigation label="Подраздел интерьера"><h3 className="panel-subsection" id={titleId}><PackageOpen aria-hidden="true" />Инвентарь</h3></PanelNavigation>
    <PanelSearch value={query} onChange={value => { setQuery(value); resetScroll() }} label="Поиск по названию" placeholder="Поиск предметов" />
    <CategoryFilters options={categories.map(([id, label]) => ({ id, label, Icon: icons[id] }))} value={category} onChange={id => { setCategory(id); resetScroll() }} label="Категории предметов" />
    <CatalogViewport label="Каталог предметов" ref={shelf}>
      {results.length ? <div className="panel-catalog-grid">{results.map(item => {
        const remaining = item.quantity - (available.get(item.id) ?? 0)
        return <CatalogCard key={item.id} name={item.name} data-inventory-item={item.id} disabled={remaining === 0} selected={remaining === 0}
          aria-label={`Добавить: ${item.name}`} title={remaining ? `${item.name} · доступно ${remaining}` : `${item.name} · все экземпляры размещены`}
          onClick={event => { if (event.detail === 0) onKeyboardAdd(item.id); else onPointerAdd?.(item.id) }}
          media={<img src={furnitureArtwork(item.thumbnail)} alt="" draggable={false} />}
          badge={<span aria-label={`Доступно ${remaining}`}>{remaining}</span>} />
      })}</div> : <p className="panel-empty">{query.trim() ? 'Предметы с таким названием не найдены.' : 'В этой категории пока нет предметов.'}</p>}
    </CatalogViewport>
  </section>
}
