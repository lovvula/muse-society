import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Grid3X3, Maximize, Minimize, Undo2 } from 'lucide-react'
import { defaultAppearance, selectChoice } from '../character/progress.ts'
import { GamePanel } from '../home/GamePanel.tsx'
import { InteriorFooter } from '../home/InteriorFooter.tsx'
import { Inventory } from '../home/Inventory.tsx'
import { RoomButton } from '../home/RoomButton.tsx'
import { addItem, defaultRoom, isFurnishing, returnAllFurnishings } from '../home/model.ts'
import { writeRoom } from '../home/progress.ts'
import { useRoomEditor } from '../home/useRoomEditor.ts'
import { ChoiceGroup } from '../salon/Salon.tsx'
import { CatalogCard, CategoryFilters, PanelAction, PanelNavigation, PanelSearch } from '../ui/CatalogUI.tsx'
import { SaveNotice, useSaveNotice } from '../ui/SaveNotice.tsx'
import { Balances, SiteHeader } from '../ui/SiteHeader.tsx'
import { WardrobePanel } from '../wardrobe/WardrobePanel.tsx'
import { wardrobeCategoryIcons } from '../wardrobe/CategoryIcons.tsx'
import { artwork } from '../wardrobe/artwork.ts'
import { categories, categoryLabels, filterGarments, ownedById } from '../wardrobe/catalog.ts'
import type { Category } from '../wardrobe/catalog.ts'
import { useWardrobe } from '../wardrobe/useWardrobe.ts'

function memoryStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  const entries = new Map<string, string>()
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => { entries.set(key, value) },
  }
}

function Example({ id, title, source, children }: { id: string; title: string; source: string; children: ReactNode }) {
  return <section className="design-card design-example" id={id} tabIndex={-1}>
    <header><h2>{title}</h2><code>{source}</code></header>
    <div className="design-example-body">{children}</div>
  </section>
}

function WardrobePreview() {
  const [storage] = useState(memoryStorage)
  const wardrobe = useWardrobe(ownedById, storage)
  const [open, setOpen] = useState(true)
  const [category, selectCategory] = useState<Category>('top')
  return <div className="design-preview-host">
    {open
      ? <WardrobePanel wardrobe={wardrobe} appearance={defaultAppearance} category={category} selectCategory={selectCategory} close={() => setOpen(false)} />
      : <PanelAction variant="secondary" onAction={() => setOpen(true)}>Открыть гардероб</PanelAction>}
  </div>
}

function InteriorPreview() {
  const [storage] = useState(() => {
    const isolated = memoryStorage()
    writeRoom(isolated, addItem(defaultRoom, 'shell-chair', 'lab-chair'))
    return isolated
  })
  const editor = useRoomEditor(storage)
  const [open, setOpen] = useState(true)
  const summary = useRef<HTMLParagraphElement>(null)
  const count = editor.room.objects.filter(isFurnishing).length
  const add = (id: string) => editor.commit(room => addItem(room, id, crypto.randomUUID()))
  return <>
    <p ref={summary} role="status" tabIndex={-1}>Предметов в демонстрационной комнате · {count}</p>
    <div className="design-preview-host">
      {open ? <GamePanel title="Интерьер" close={() => setOpen(false)}>
        <Inventory room={editor.room} onKeyboardAdd={add} onPointerAdd={add} />
        <InteriorFooter editor={editor} pending={false} canCollect={count > 0} onCollect={() => {
          editor.commit(returnAllFurnishings)
          summary.current?.focus({ preventScroll: true })
        }} />
      </GamePanel> : <PanelAction variant="secondary" onAction={() => setOpen(true)}>Открыть интерьер</PanelAction>}
    </div>
  </>
}

function SalonPreview() {
  const [appearance, setAppearance] = useState(defaultAppearance)
  const [group, setGroup] = useState<'freckles' | 'hair'>('freckles')
  return <div className="salon-panel design-salon-preview">
    <PanelNavigation label="Примеры внешности">
      <RoomButton aria-pressed={group === 'freckles'} onAction={() => setGroup('freckles')}>Веснушки</RoomButton>
      <RoomButton aria-pressed={group === 'hair'} onAction={() => setGroup('hair')}>Причёски</RoomButton>
    </PanelNavigation>
    <ChoiceGroup groupId={group} outfit={[]} editor={{
      appearance, choose: (group, id) => setAppearance(current => selectChoice(current, group, id)),
    }} />
  </div>
}

function FormPreview() {
  const [query, setQuery] = useState('')
  const [grid, setGrid] = useState(true)
  return <div className="design-form">
    <PanelSearch label="Демонстрационный поиск" placeholder="Поиск по названию" value={query} onChange={setQuery} />
    <label className="lab-field"><span>Графический слот</span>
      <select defaultValue="Одежда"><option>Одежда</option><option>Украшения</option><option>Аксессуары</option></select>
    </label>
    <label className="lab-toggle"><Grid3X3 size={15} aria-hidden="true" />
      <input type="checkbox" checked={grid} onChange={event => setGrid(event.target.checked)} />Сетка
    </label>
  </div>
}

function FilterPreview({ startCompact = false }: { startCompact?: boolean }) {
  const [compact, setCompact] = useState(startCompact)
  const [category, setCategory] = useState<Category>('top')
  const [query, setQuery] = useState('')
  const [group, setGroup] = useState<'all' | 'limited'>('all')
  const results = filterGarments(ownedById, category, query).filter(item => group === 'all' || item.limited)
  return <>
    <label className="lab-toggle"><input type="checkbox" checked={compact} onChange={event => setCompact(event.target.checked)} />Компактный контейнер</label>
    <div className="design-filter-host" data-compact={compact}>
      <div className="game-panel design-filter-panel">
        <PanelNavigation label="Коллекция">
          <RoomButton aria-pressed={group === 'all'} onAction={() => setGroup('all')}>Все вещи</RoomButton>
          <RoomButton aria-pressed={group === 'limited'} onAction={() => setGroup('limited')}>Лимитированные</RoomButton>
        </PanelNavigation>
        <PanelSearch label="Фильтр по названию одежды" value={query} onChange={setQuery} />
        <CategoryFilters label="Категории в примере" options={categories.map(id => ({
          id, label: categoryLabels[id], Icon: wardrobeCategoryIcons[id],
        }))} value={category} onChange={setCategory} />
        <p role="status">Найдено предметов · {results.length}</p>
      </div>
    </div>
  </>
}

function DialogPreview() {
  const [confirmed, setConfirmed] = useState(0)
  return <>
    <InteriorFooter editor={{ save: () => true, saveStatus: 'idle' }} pending={false} canCollect
      onCollect={() => setConfirmed(value => value + 1)} />
    <p role="status">{confirmed ? `Подтверждено · ${confirmed}` : 'Ожидает подтверждения'}</p>
  </>
}

function NoticePreview() {
  const { notice, notify } = useSaveNotice()
  return <>
    <div className="design-actions">
      <PanelAction onAction={() => notify(true)}>Показать успех</PanelAction>
      <PanelAction variant="secondary" onAction={() => notify(false)}>Показать ошибку</PanelAction>
    </div>
    <SaveNotice notice={notice} />
  </>
}

function LoadingPreview() {
  const [loading, setLoading] = useState(false)
  useEffect(() => {
    if (!loading) return
    const timer = window.setTimeout(() => setLoading(false), 1800)
    return () => window.clearTimeout(timer)
  }, [loading])
  return <>
    <PanelAction variant="secondary" onAction={() => setLoading(true)} disabled={loading}>
      {loading ? 'Сохранение…' : 'Показать сохранение в процессе'}
    </PanelAction>
    <InteriorFooter editor={{ save: () => true, saveStatus: loading ? 'saving' : 'idle' }}
      pending={false} canCollect={false} onCollect={() => {}} />
  </>
}

export function ButtonsPanel() {
  const [zoom, setZoom] = useState(false)
  const [action, setAction] = useState('')
  return <div className="design-stack">
    <Example id="actions" title="Основные и второстепенные действия" source="PanelAction · InteriorFooter">
      <p>Наведите курсор для hover, удерживайте кнопку для active. Клавиша Tab показывает focus, Enter или пробел выполняет действие.</p>
      <div className="design-actions">
        <PanelAction onAction={() => setAction('Основное действие выполнено')}><Check size={16} aria-hidden="true" />Основная</PanelAction>
        <PanelAction variant="secondary" onAction={() => setAction('Второстепенное действие выполнено')}>Второстепенная</PanelAction>
        <PanelAction disabled onAction={() => {}}>Недоступная</PanelAction>
        <button type="button" className="primary-button" onClick={() => setAction('Действие салона выполнено')}>Кнопка салона</button>
      </div>
      <p className="design-feedback" role="status">{action}</p>
      <LoadingPreview />
    </Example>
    <Example id="round" title="Круглые кнопки управления" source="RoomButton · .round-button">
      <div className="design-actions">
        <RoomButton className="round-button" onAction={() => setZoom(!zoom)} aria-label="Крупный план" aria-pressed={zoom}>
          {zoom ? <Minimize size={18} aria-hidden="true" /> : <Maximize size={18} aria-hidden="true" />}
        </RoomButton>
        <RoomButton className="round-button" disabled={!zoom} onAction={() => setZoom(false)} aria-label="Отменить приближение">
          <Undo2 size={18} aria-hidden="true" />
        </RoomButton>
        <p role="status">{zoom ? 'Крупный план' : 'Общий план'}</p>
      </div>
    </Example>
  </div>
}

export function ComponentsPanel() {
  return <div className="design-stack">
    <Example id="inputs" title="Поиск, select и переключатель" source="PanelSearch · Asset Lab"><FormPreview /></Example>
    <Example id="clothing" title="Карточки одежды и поле имени образа" source="WardrobePanel · CatalogCard">
      <p>Выберите вещь и откройте «Сохранить образ», чтобы проверить обычное поле ввода.</p>
      <WardrobePreview />
    </Example>
    <Example id="furniture" title="Карточки интерьера и прокрутка" source="GamePanel · Inventory · CatalogViewport"><InteriorPreview /></Example>
    <Example id="salon-cards" title="Карточки салона красоты" source="ChoiceGroup · .choice"><SalonPreview /></Example>
    <Example id="balances" title="Coins и Gems" source="Balances"><div className="design-balance-preview"><Balances coins={2000} gems={50} /></div></Example>
    <a className="design-text-link" href="#design-lab/notifications/confirmation">Модальное окно подтверждения</a>
    <a className="design-text-link" href="#design-lab/patterns/filters">Вкладки, фильтры и выпадающее меню</a>
  </div>
}

export function NotificationsPanel() {
  return <div className="design-stack">
    <Example id="save-notice" title="Успех и ошибка сохранения" source="SaveNotice · useSaveNotice"><NoticePreview /></Example>
    <Example id="confirmation" title="Подтверждение действия" source="InteriorFooter"><DialogPreview /></Example>
  </div>
}

function RevealPreview() {
  const [shown, setShown] = useState(false)
  const [sequence, setSequence] = useState(0)
  return <div className="design-preview-host design-motion-host">
    <div className="design-actions">
      <PanelAction onAction={() => { setSequence(value => value + 1); setShown(true) }}>Показать появление панели</PanelAction>
      <PanelAction variant="secondary" onAction={() => setShown(false)} disabled={!shown}>Скрыть панель</PanelAction>
    </div>
    {shown && <GamePanel title="Игровая панель" key={sequence} close={() => setShown(false)}><p>Появление за 220 мс</p></GamePanel>}
  </div>
}

export function MotionPanel() {
  return <div className="design-stack">
    <Example id="reveal" title="Появление и исчезновение" source="GamePanel · SaveNotice">
      <RevealPreview />
      <p>Уведомление появляется за 250 мс, через 3 секунды начинает исчезать и убирается через 300 мс.</p>
      <NoticePreview />
      <p>Панель и уведомление учитывают системную настройку уменьшенного движения.</p>
    </Example>
    <Example id="menu-motion" title="Меню и переходы контролов" source="CategoryFilters · PanelAction">
      <p>Откройте компактный фильтр через Enter или касание. Escape закрывает список и возвращает фокус. Меню открывается сразу, переходы цвета кнопок и карточек занимают 150 мс.</p>
      <FilterPreview startCompact />
      <div className="design-actions"><PanelAction onAction={() => {}}>Наведите или удерживайте кнопку</PanelAction></div>
    </Example>
  </div>
}

function ProductPreview() {
  const [selected, setSelected] = useState(false)
  const item = ownedById.get('everyday-tee')!
  return <div className="design-product-grid">
    <CatalogCard name={item.name} selected={selected} aria-pressed={selected} onClick={() => setSelected(value => !value)}
      description={`${item.collection} · 350 Coins`} badge="Демо"
      media={<img src={artwork(item.thumbnail)} alt="" />} />
    <p role="status">{selected ? 'Вещь выбрана для примерки' : 'Выберите карточку для примерки'}</p>
  </div>
}

function NavigationPreview() {
  const [page, setPage] = useState<'home' | 'salon'>('home')
  return <SiteHeader page={page} onNavigate={setPage} profile={<div className="profile"><span>muse.demo</span></div>} />
}

export function PatternsPanel() {
  return <div className="design-stack">
    <Example id="wardrobe" title="Панель гардероба" source="WardrobePanel"><WardrobePreview /></Example>
    <Example id="interior" title="Панель интерьера и каталог предметов" source="GamePanel · Inventory · InteriorFooter"><InteriorPreview /></Example>
    <Example id="filters" title="Панель фильтрации" source="PanelNavigation · PanelSearch · CategoryFilters"><FilterPreview /></Example>
    <Example id="product" title="Карточка товара" source="CatalogCard"><ProductPreview /></Example>
    <Example id="dialog" title="Диалог подтверждения" source="InteriorFooter"><DialogPreview /></Example>
    <Example id="navigation" title="Верхняя навигация" source="SiteHeader"><NavigationPreview /></Example>
  </div>
}
