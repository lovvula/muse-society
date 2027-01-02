import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, RefObject } from 'react'
import { Copy, Download, Moon, Sun } from 'lucide-react'
import { PanelAction, PanelNavigation } from '../ui/CatalogUI.tsx'
import { RoomButton } from '../home/RoomButton.tsx'
import {
  brandAssets, brandRoot, brandUrl, colors, dimensions, faviconFiles, functionalIcons, wardrobeIcons,
} from './catalog.ts'

function useCopy() {
  const [message, setMessage] = useState('')
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setMessage('Скопировано · ' + value)
    } catch {
      setMessage('Копирование недоступно. Выделите значение в карточке.')
    }
  }
  return { copy, message }
}

export function BrandPanel() {
  const [background, setBackground] = useState<'auto' | 'light' | 'dark'>('auto')
  const { copy, message } = useCopy()
  return <>
    <PanelNavigation label="Фон предпросмотра">
      <RoomButton aria-pressed={background === 'auto'} onAction={() => setBackground('auto')}>По назначению</RoomButton>
      <RoomButton aria-pressed={background === 'light'} onAction={() => setBackground('light')}><Sun size={15} aria-hidden="true" />Светлый</RoomButton>
      <RoomButton aria-pressed={background === 'dark'} onAction={() => setBackground('dark')}><Moon size={15} aria-hidden="true" />Тёмный</RoomButton>
    </PanelNavigation>
    <p className="design-feedback" role="status">{message}</p>
    <div className="design-grid design-brand-grid">
      {brandAssets.map(asset => <article id={asset.id} className="design-card design-brand-card" key={asset.id} tabIndex={-1}>
        <div className="design-asset-preview" data-background={background === 'auto' ? asset.background : background} data-kind={asset.svg.split('/')[0]}>
          <img src={brandUrl(asset.svg)} alt={asset.label} />
        </div>
        <div className="design-card-body">
          <h2>{asset.label}</h2><p>{asset.use}</p>
          <code>{brandRoot + asset.svg}</code>
          <div className="design-actions">
            <PanelAction variant="secondary" onAction={() => void copy(brandRoot + asset.svg)}><Copy size={14} aria-hidden="true" />Путь SVG</PanelAction>
            <PanelAction variant="secondary" onAction={() => void copy(brandRoot + asset.png)}><Copy size={14} aria-hidden="true" />Путь PNG</PanelAction>
            {[asset.svg, asset.png].map(file => <a key={file} className="panel-save-secondary" href={brandUrl(file)} download={file.split('/').at(-1)}
              aria-label={`Скачать ${file.split('.').at(-1)?.toUpperCase()} · ${asset.label}`}>
              <Download size={14} aria-hidden="true" />{file.split('.').at(-1)?.toUpperCase()}
            </a>)}
          </div>
          {asset.svg.startsWith('favicon/') && <details className="design-exports">
            <summary>Форматы и размеры favicon</summary>
            <ul>{faviconFiles.map(file => <li key={file}>
              <a href={brandUrl(file)} download={file.split('/').at(-1)}>{file.split('/').at(-1)}</a>
              <button type="button" className="text-button" onClick={() => void copy(brandRoot + file)} aria-label={`Копировать путь ${file.split('/').at(-1)}`}>
                <Copy size={13} aria-hidden="true" />
              </button>
            </li>)}</ul>
          </details>}
        </div>
      </article>)}
    </div>
  </>
}

function useMeasure(ref: RefObject<HTMLElement | null>, measure: (element: HTMLElement) => void) {
  const callback = useRef(measure)
  useEffect(() => { callback.current = measure }, [measure])
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const update = () => callback.current(element)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])
}

export function ColorsPanel() {
  const root = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  const { copy, message } = useCopy()
  useMeasure(root, element => {
    const style = getComputedStyle(element)
    setValues(Object.fromEntries(colors.flatMap(([, tokens]) => tokens.map(([name]) =>
      [name, style.getPropertyValue(name).trim().replace(/#[\da-f]+/gi, hex => hex.toUpperCase())],
    ))))
  })
  return <div ref={root} className="design-stack">
    <p className="design-feedback" role="status">{message}</p>
    {colors.map(([group, tokens]) => <section key={group} className="design-group">
      <h2>{group}</h2>
      <div className="design-grid design-color-grid">
        {tokens.map(([name, use]) => <article key={name} id={name.slice(2)} tabIndex={-1} className="design-card">
          <div className="design-color-swatch" aria-hidden="true"
            style={group === 'Тени' ? { boxShadow: `var(${name})` } : { background: `var(${name})` }} />
          <div className="design-card-body">
            <h3>{use}</h3>
            <button type="button" className="design-copy" onClick={() => void copy(name)} aria-label={`Копировать переменную ${name}`}>
              <code>{name}</code><Copy size={14} aria-hidden="true" />
            </button>
            {values[name] && <button type="button" className="design-copy" onClick={() => void copy(values[name])} aria-label={`Копировать значение ${name}`}>
              <code>{values[name]}</code><Copy size={14} aria-hidden="true" />
            </button>}
          </div>
        </article>)}
      </div>
    </section>)}
  </div>
}

const typeNames = {
  h1: 'H1 · заголовок салона', h2: 'H2 · заголовок панели', h3: 'H3 · подраздел инвентаря',
  h4: 'H4 · стиль браузера', h5: 'H5 · стиль браузера', h6: 'H6 · стиль браузера',
  legend: 'Легенда группы выбора', body: 'Основной текст панели', salon: 'Описание в салоне',
  name: 'Подпись карточки', description: 'Дополнительная подпись карточки',
} as const
type TypeId = keyof typeof typeNames

export function TypographyPanel() {
  const root = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<Partial<Record<TypeId, string>>>({})
  useMeasure(root, element => {
    setValues(Object.fromEntries([...element.querySelectorAll<HTMLElement>('[data-type]')].map(sample => {
      const style = getComputedStyle(sample)
      return [sample.dataset.type, `${style.fontFamily} · ${style.fontSize} / ${style.lineHeight} · ${style.fontWeight} · ${style.fontStyle}`]
    })))
  })
  function row(id: TypeId, sample: React.ReactNode) {
    return <div className="design-type-row"><div aria-hidden="true">{sample}</div><div><strong>{typeNames[id]}</strong><code>{values[id]}</code></div></div>
  }
  return <div ref={root} className="design-stack design-type-scope">
    <section className="design-card design-card-body" id="headings" tabIndex={-1}>
      <h2>Заголовки</h2>
      {row('h1', <div className="panel-title"><h1 data-type="h1">Салон красоты</h1></div>)}
      {row('h2', <div className="design-type-panel game-panel"><div className="game-panel-header"><h2 data-type="h2">Гардероб</h2></div></div>)}
      {row('h3', <div className="panel-navigation"><h3 data-type="h3" className="panel-subsection">Инвентарь</h3></div>)}
      {row('h4', <h4 data-type="h4">Заголовок четвёртого уровня</h4>)}
      {row('h5', <h5 data-type="h5">Заголовок пятого уровня</h5>)}
      {row('h6', <h6 data-type="h6">Заголовок шестого уровня</h6>)}
    </section>
    <section className="design-card design-card-body" id="body-text" tabIndex={-1}>
      <h2>Текст и подписи</h2>
      {row('legend', <fieldset className="choice-group"><legend data-type="legend">Форма глаз</legend></fieldset>)}
      {row('body', <p className="panel-empty" data-type="body">В этой категории пока нет предметов.</p>)}
      {row('salon', <div className="panel-title"><p data-type="salon">Выбери тип фигуры и оттенок кожи</p></div>)}
      {row('name', <div className="panel-card design-type-card"><span className="panel-card-name" data-type="name">Everyday Tee</span></div>)}
      {row('description', <div className="panel-card design-type-card"><span className="panel-card-description" data-type="description">Лимитированная коллекция</span></div>)}
    </section>
  </div>
}

const iconSizes = [14, 19, 24, 32, 48] as const
export function IconsPanel() {
  const [size, setSize] = useState<number>(24)
  const sizing = { width: size, height: size }
  return <>
    <PanelNavigation label="Размер иконок">
      {iconSizes.map(option => <RoomButton key={option} aria-pressed={size === option} onAction={() => setSize(option)}>{option} px</RoomButton>)}
    </PanelNavigation>
    <div className="design-stack">
      {([['Функциональные', functionalIcons, 'lucide-react'], ['Категории гардероба', wardrobeIcons, 'src/wardrobe/CategoryIcons.tsx']] as const)
        .map(([group, icons, source]) => <section key={group} className="design-group">
          <h2>{group}</h2>
          <div className="design-grid design-icon-grid">
            {icons.map(({ name, use, Icon }) => <article className="design-card design-icon-card" key={name} id={`icon-${name}`} tabIndex={-1}>
              <div><Icon style={sizing} aria-hidden="true" /></div>
              <h3>{use}</h3><code>{name}</code><small>{source}</small>
            </article>)}
          </div>
        </section>)}
      <section className="design-group">
        <h2>Фирменные</h2>
        <div className="design-grid design-icon-grid">
          {brandAssets.filter(asset => !asset.svg.startsWith('logos/')).map(asset =>
            <article className="design-card design-icon-card" id={`icon-${asset.id}`} tabIndex={-1} key={asset.id}>
              <div data-background={asset.background}><img src={brandUrl(asset.svg)} style={sizing} alt="" /></div>
              <h3>{asset.label}</h3><code>{asset.svg}</code><p>{asset.use}</p>
              <a href={`#design-lab/brand/${asset.id}`}>Исходный файл</a>
            </article>)}
        </div>
      </section>
    </div>
  </>
}

export function LayoutPanel() {
  const root = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<Record<string, string>>({})
  useMeasure(root, element => {
    const style = getComputedStyle(element.querySelector('.design-token-probe')!)
    setValues(Object.fromEntries(dimensions.map(([name]) => [name, style.getPropertyValue(name).trim()])))
  })
  return <section id="geometry" tabIndex={-1} className="design-stack design-type-scope" ref={root}>
    <div className="game-panel design-token-probe" aria-hidden="true" />
    <div className="design-grid design-color-grid">
      {dimensions.map(([name, label]) => <article key={name} className="design-card design-card-body">
        <h2>{label}</h2><code>{name}</code><strong>{values[name]}</strong>
        <div aria-hidden="true" className="design-dimension" style={{
          '--sample-value': values[name], '--sample-radius': name.endsWith('radius') ? values[name] : undefined,
        } as CSSProperties} />
      </article>)}
    </div>
    <div className="design-card design-card-body">
      <h2>Сетка и адаптация</h2>
      <p>Каталог использует две колонки. До 900 px по ширине контейнера фильтры сворачиваются, а миниатюра занимает колонку 48 px. До 700 px верхний отступ панели освобождает место для переключателя режима.</p>
      <p>Шапка переносит игровое меню на новую строку до 820 px по ширине окна и уплотняет контролы до 460 px.</p>
    </div>
  </section>
}
