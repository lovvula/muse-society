import { wardrobeCategoryIcons } from './CategoryIcons.tsx'
import { useRef, useState } from 'react'
import { Bookmark, Check, RotateCcw, Trash2, X } from 'lucide-react'
import { RoomButton } from '../home/RoomButton.tsx'
import { GamePanel } from '../home/GamePanel.tsx'
import { CatalogCard, CatalogViewport, CategoryFilters, PanelAction, PanelFooter, PanelNavigation, PanelSearch } from '../ui/CatalogUI.tsx'
import { normalizeSearch } from '../ui/search.ts'
import { SaveNotice, useSaveNotice } from '../ui/SaveNotice.tsx'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import { characterLayers } from '../character/catalog.ts'
import type { Appearance } from '../character/catalog.ts'
import { cameras, rasterLayer } from '../character/model.ts'
import { artwork } from './artwork.ts'
import { categories, categoryLabels, garmentCategory, filterGarments } from './catalog.ts'
import type { Category, Garment } from './catalog.ts'
import { clothingOutfit, maxNameLength, sameOutfit } from './model.ts'
import type { useWardrobe } from './useWardrobe.ts'
import './wardrobe.css'

type Props = { wardrobe: ReturnType<typeof useWardrobe>; appearance: Appearance; category: Category; selectCategory: (category: Category) => void; close: () => void }
const square = { x: 0, y: 0, width: 128, height: 128 }
function Thumbnail({ item }: { item: Garment }) {
  const image = rasterLayer(item.id, item.name, item.slot, artwork(item.thumbnail), item.thumbnail, square)
  return <CharacterRenderer frame={square} layers={[{ ...image, tint: item.thumbnailTint }]} />
}
export function WardrobePanel({ wardrobe, appearance, category, selectCategory, close }: Props) {
  const [saved, setSaved] = useState(false)
  const [query, setQuery] = useState('')
  const [lookQuery, setLookQuery] = useState('')
  const [name, setName] = useState('')
  const [naming, setNaming] = useState(false)
  const shelf = useRef<HTMLDivElement>(null)
  const { current, looks, wear, inventory } = wardrobe
  const { notice, notify } = useSaveNotice()
  const clothes = clothingOutfit(current, inventory)
  const items = filterGarments(inventory, category, query)
  const matchingLooks = looks.filter(look => normalizeSearch(look.name).includes(normalizeSearch(lookQuery)))
  const resetScroll = () => shelf.current?.scrollTo({ top: 0 })
  return <GamePanel title="Гардероб" className="wardrobe" close={close}>
    <div className="panel-catalog-section">
      <PanelNavigation label="Разделы гардероба">
        <RoomButton aria-pressed={!saved} onAction={() => { setSaved(false); resetScroll() }}>Мои вещи</RoomButton>
        <RoomButton aria-pressed={saved} onAction={() => { setSaved(true); resetScroll() }}>Образы · {looks.length}</RoomButton>
      </PanelNavigation>
      <PanelSearch label={saved ? 'Поиск образов' : 'Поиск одежды'} value={saved ? lookQuery : query} onChange={value => { if (saved) setLookQuery(value); else setQuery(value); resetScroll() }} />
      {!saved && <CategoryFilters label="Категории одежды" value={category} onChange={id => { selectCategory(id); resetScroll() }} options={categories.map(id => ({
        id, label: categoryLabels[id], Icon: wardrobeCategoryIcons[id], marked: current.some(itemId => { const item = inventory.get(itemId); return item && garmentCategory(item) === id }),
      }))} />}
      <CatalogViewport label={saved ? 'Коллекция образов' : 'Каталог одежды'} ref={shelf} className={saved ? 'look-catalog' : 'clothing-catalog'}>
        {saved ? <div className="saved-looks">
          {!matchingLooks.length && <p className="panel-empty">{lookQuery.trim() ? 'Образы с таким названием не найдены.' : 'Сохрани наряд, чтобы примерить его снова.'}</p>}
          {matchingLooks.map(look => <div className="saved-look" key={look.id}>
            <CatalogCard name={look.name} selected={sameOutfit(clothes, clothingOutfit(look.outfit, inventory))} aria-pressed={sameOutfit(clothes, clothingOutfit(look.outfit, inventory))}
              aria-label={'Примерить образ «' + look.name + '»'} onClick={() => wardrobe.wearLook(look.outfit)}
              media={<CharacterRenderer frame={cameras.full} layers={characterLayers(appearance, look.outfit)} />} />
            <RoomButton className="look-remove" aria-label={'Удалить образ «' + look.name + '»'} onAction={() => wardrobe.removeLook(look.id)}><Trash2 aria-hidden="true" /></RoomButton>
          </div>)}
        </div> : <>
          {items.length ? <div className="panel-catalog-grid">{items.map(item => {
            const worn = current.includes(item.id)
            const action = (worn ? 'Снять ' : 'Надеть ') + item.name
            return <CatalogCard key={item.id} name={item.name} selected={worn} aria-pressed={worn} aria-label={action} title={action}
              onClick={() => wardrobe.toggle(item.id)} media={<Thumbnail item={item} />}
              description={item.limited ? item.collection + ' · Лимитированный' : undefined} />
          })}</div> : <p className="panel-empty">{query.trim() ? 'Одежда с таким названием не найдена.' : 'В этой категории пока нет вещей.'}</p>}
          {items.some(item => item.temporary) && <p className="panel-empty catalog-note">Временная графика</p>}
        </>}
      </CatalogViewport>
    </div>
    <PanelFooter className="wardrobe-footer">
      <div className="outfit-actions"><RoomButton disabled={!clothes.length} onAction={() => wear(current.filter(id => inventory.get(id)?.category === 'jewelry'))}><RotateCcw aria-hidden="true" />Сбросить</RoomButton></div>
      <SaveNotice notice={notice} />
      <PanelAction onAction={() => notify(wardrobe.save())}><Check aria-hidden="true" />Сохранить</PanelAction>
      <div className="look-save-row">
        {naming ? <form onSubmit={event => {
          event.preventDefault()
          if (!name.trim()) return
          const success = wardrobe.saveLook(name)
          notify(success, 'Образ сохранен')
          if (success) { setName(''); setNaming(false); setSaved(true); setLookQuery(''); resetScroll() }
        }} onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); setNaming(false) } }}>
          <input autoFocus aria-label="Название образа" placeholder="Название образа" maxLength={maxNameLength} value={name} onChange={event => setName(event.target.value)} />
          <button type="submit" className="look-submit" disabled={!name.trim()} aria-label="Добавить образ"><Check aria-hidden="true" /></button>
          <RoomButton className="look-remove" onAction={() => setNaming(false)} aria-label="Отменить сохранение образа"><X aria-hidden="true" /></RoomButton>
        </form> : <PanelAction variant="secondary" onAction={() => setNaming(true)}><Bookmark aria-hidden="true" />Сохранить образ</PanelAction>}
      </div>
    </PanelFooter>
  </GamePanel>
}
