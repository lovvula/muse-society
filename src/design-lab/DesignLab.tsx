import { useEffect, useRef, useState } from 'react'
import { ArrowDownRight, ArrowUpRight, ChevronDown } from 'lucide-react'
import { PanelSearch } from '../ui/CatalogUI.tsx'
import { normalizeSearch } from '../ui/search.ts'
import { brandLogo } from '../ui/SiteHeader.tsx'
import {
  brandAssets, brandUrl, colors, examples, functionalIcons, primaryLogo, sections, wardrobeIcons,
} from './catalog.ts'
import type { Section } from './catalog.ts'
import DeveloperLinks from './DeveloperLinks.tsx'
import { BrandPanel, ColorsPanel, IconsPanel, LayoutPanel, TypographyPanel } from './ReferencePanels.tsx'
import { ButtonsPanel, ComponentsPanel, MotionPanel, NotificationsPanel, PatternsPanel } from './PreviewPanels.tsx'
import './designLab.css'

function href(section: Section, item?: string) {
  return `#design-lab${section === 'overview' ? '' : '/' + section}${item ? '/' + item : ''}`
}

function readLocation() {
  const [, id, item] = window.location.hash.split('/')
  const section = sections.find(([key]) => key === id)?.[0] ?? 'overview'
  return { section, item }
}

type SearchEntry = { section: Section; title: string; detail: string; item?: string; keywords?: string }
const searchIndex: SearchEntry[] = [
  ...sections.map(([section, title, detail]) => ({ section, title, detail })),
  ...brandAssets.map(asset => ({ section: 'brand' as const, item: asset.id, title: asset.label, detail: asset.svg, keywords: asset.use })),
  ...colors.flatMap(([group, tokens]) => tokens.map(([name, use]) => ({
    section: 'colors' as const, item: name.slice(2), title: name, detail: use, keywords: group + ' токен цвет HEX',
  }))),
  ...[...functionalIcons, ...wardrobeIcons].map(({ name, use }) => ({
    section: 'icons' as const, item: 'icon-' + name, title: name, detail: use, keywords: 'иконка',
  })),
  ...brandAssets.filter(asset => !asset.svg.startsWith('logos/')).map(asset => ({
    section: 'icons' as const, item: 'icon-' + asset.id, title: asset.label, detail: asset.svg, keywords: 'фирменная иконка',
  })),
  ...(Object.keys(examples) as (keyof typeof examples)[]).flatMap(section => examples[section].map(([item, title, keywords]) =>
    ({ section, item, title, detail: sections.find(([id]) => id === section)![1], keywords }),
  )),
]

const panels = {
  overview: Overview, brand: BrandPanel, colors: ColorsPanel, typography: TypographyPanel, buttons: ButtonsPanel,
  icons: IconsPanel, components: ComponentsPanel, notifications: NotificationsPanel, layout: LayoutPanel, motion: MotionPanel, patterns: PatternsPanel,
} satisfies Record<Section, React.ComponentType>

function SectionNav({ current, onChoose }: { current: Section; onChoose: () => void }) {
  return <nav className="design-nav" aria-label="Разделы Design Lab">
    {sections.map(([id, title, , Icon]) => <a key={id} href={href(id)} aria-current={current === id ? 'page' : undefined} onClick={onChoose}>
      <Icon size={17} strokeWidth={1.7} aria-hidden="true" /><span>{title}</span>
    </a>)}
  </nav>
}

function Overview() {
  return <>
    <div className="design-hero">
      <div className="design-hero-copy">
        <p className="design-kicker">Библиотека интерфейса</p>
        <h1 id="design-title" tabIndex={-1}>Design Lab</h1>
        <p>Современный fashion-журнал, ностальгия по браузерным играм 2000-х и цифровая мода Muse Society.</p>
        <a className="design-text-link" href={href('components')}>Открыть UI Kit <ArrowUpRight size={17} aria-hidden="true" /></a>
      </div>
      <div className="design-hero-art"><img src={brandUrl(primaryLogo)} alt="Muse Society" /></div>
    </div>
    <section className="design-overview-principles">
      <h2>Принципы интерфейса</h2>
      <p>Сначала читаются персонаж и предметы, затем название раздела и основное действие. Кремовые панели и пудровый фон поддерживают журнальную типографику, а винно-розовый акцент выделяет действие и выбор.</p>
      <p>Примеры используют компоненты игры. Наряды, предметы комнаты и подтверждения сохраняются только в памяти текущей демонстрации.</p>
    </section>
    <section className="design-group">
      <h2>Разделы библиотеки</h2>
      <div className="design-grid design-overview-grid">
        {sections.slice(1).map(([id, title, description, Icon]) => <a className="design-card design-overview-link" key={id} href={href(id)}>
          <span className="design-overview-icon"><Icon size={20} strokeWidth={1.7} aria-hidden="true" /></span>
          <span><strong>{title}</strong><small>{description}</small></span><ArrowUpRight size={15} aria-hidden="true" />
        </a>)}
      </div>
    </section>
  </>
}

export default function DesignLab() {
  const [route, setRoute] = useState(readLocation)
  const [query, setQuery] = useState('')
  const mobileNav = useRef<HTMLDetailsElement>(null)
  const hasNavigated = useRef(false)
  const terms = normalizeSearch(query).split(/\s+/).filter(Boolean)
  const results = terms.length ? searchIndex.filter(({ title, detail, keywords }) => {
    const text = normalizeSearch(`${title} ${detail} ${keywords ?? ''}`)
    return terms.every(term => text.includes(term))
  }) : []
  const section = sections.find(([id]) => id === route.section)!
  const Panel = panels[route.section]
  function choose() {
    setQuery('')
    if (mobileNav.current) mobileNav.current.open = false
  }
  useEffect(() => {
    function sync() {
      hasNavigated.current = true
      choose()
      setRoute(readLocation())
    }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  useEffect(() => {
    document.title = route.section === 'overview' ? 'Muse Society — Design Lab' : `Design Lab — ${section[1]}`
  }, [route.section, section])
  useEffect(() => {
    const target = route.item && document.getElementById(route.item)
    if (target) {
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
    } else if (hasNavigated.current) {
      window.scrollTo(0, 0)
      document.getElementById('design-title')?.focus({ preventScroll: true })
    }
  }, [route])
  return <div className="design-lab panel-theme">
    <header className="site-header design-top">
      <a className="wordmark" href="#salon" aria-label="Muse Society — в игру"><img src={brandLogo} width="672" height="310" alt="Muse Society" /></a>
      <a className="design-back" href="#salon">В игру <ArrowUpRight size={15} aria-hidden="true" /></a>
      <DeveloperLinks designCurrent />
    </header>
    <div className="design-workspace">
      <aside className="design-sidebar">
        <div className="design-desktop-nav"><SectionNav current={route.section} onChoose={choose} /></div>
        <details ref={mobileNav} className="design-mobile-nav">
          <summary>Разделы · {section[1]} <ChevronDown size={17} aria-hidden="true" /></summary>
          <SectionNav current={route.section} onChoose={choose} />
        </details>
      </aside>
      <main className="design-main">
        <div className="design-search">
          <PanelSearch label="Поиск по библиотеке" placeholder="Поиск по библиотеке" value={query} onChange={setQuery} />
        </div>
        {terms.length > 0 && <section className="design-card design-results">
          <h2 role="status">{results.length ? `Найдено · ${results.length}` : 'Совпадений нет'}</h2>
          {results.length > 0 && <ul>{results.map(result => <li key={href(result.section, result.item)}>
            <a href={href(result.section, result.item)} onClick={() => {
              const sameLocation = window.location.hash === href(result.section, result.item)
              choose()
              if (sameLocation) {
                hasNavigated.current = true
                setRoute(readLocation())
              }
            }}>
              <span><strong>{result.title}</strong><small>{result.detail}</small></span>
              <ArrowDownRight size={16} aria-hidden="true" />
            </a>
          </li>)}</ul>}
        </section>}
        {route.section !== 'overview' && <header className="design-section-heading">
          <h1 id="design-title" tabIndex={-1}>{section[1]}</h1>
          <p>{section[2]}</p>
        </header>}
        <Panel key={route.section} />
      </main>
    </div>
  </div>
}
