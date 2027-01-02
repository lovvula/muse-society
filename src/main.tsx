import { lazy, StrictMode, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FlaskConical } from 'lucide-react'
import { AssetLab } from './lab/AssetLab.tsx'
import { CharacterRenderer } from './character/CharacterRenderer.tsx'
import { characterLayers } from './character/catalog.ts'
import { cameras } from './character/model.ts'
import { useEditor } from './character/useEditor.ts'
import { Home } from './home/Home.tsx'
import { useRoomEditor } from './home/useRoomEditor.ts'
import { wardrobeInventory } from './wardrobe/catalog.ts'
import { useWardrobe } from './wardrobe/useWardrobe.ts'
import { Salon } from './salon/Salon.tsx'
import { SiteHeader } from './ui/SiteHeader.tsx'
import './styles.css'

const DesignLab = import.meta.env.DEV ? lazy(() => import('./design-lab/DesignLab.tsx')) : null
const DeveloperLinks = import.meta.env.DEV ? lazy(() => import('./design-lab/DeveloperLinks.tsx')) : null
const player = 'i.m.ulyana'
const inventory = wardrobeInventory(player)

function currentPage(): 'lab' | 'home' | 'salon' | 'design' {
  if (import.meta.env.DEV && /^#design-lab(?:\/|$)/.test(window.location.hash)) return 'design'
  if (window.location.hash === '#asset-lab') return 'lab'
  if (window.location.hash === '#home') return 'home'
  return 'salon'
}

function App() {
  const [page, setPage] = useState(currentPage)
  const wardrobe = useWardrobe(inventory)
  const editor = useEditor(wardrobe.legacyAccessory)
  const roomEditor = useRoomEditor()
  const layers = characterLayers(editor.appearance, wardrobe.current)

  useEffect(() => {
    function syncPage() { setPage(currentPage()) }
    window.addEventListener('hashchange', syncPage)
    return () => window.removeEventListener('hashchange', syncPage)
  }, [])

  useEffect(() => {
    if (page === 'design') return
    const titles = { lab: 'Asset Lab', home: 'Мои апартаменты', salon: 'Салон красоты' }
    document.title = `Muse Society — ${titles[page]}`
  }, [page])

  if (page === 'design') {
    return DesignLab && <Suspense fallback={<p role="status">Загрузка…</p>}><DesignLab /></Suspense>
  }

  const assetLink = <a className="lab-link" href="#asset-lab" aria-current={page === 'lab' ? 'page' : undefined}>
    <FlaskConical size={18} aria-hidden="true" /><span>Asset Lab</span>
  </a>
  return (
    <>
      <SiteHeader page={page} profile={<div className="profile">
          <div className="profile-photo"><CharacterRenderer layers={layers} frame={cameras.profile} /></div>
          <span>{player}</span>
        </div>} tools={DeveloperLinks
          ? <Suspense fallback={assetLink}><DeveloperLinks assetCurrent={page === 'lab'} /></Suspense>
          : assetLink} />
      {page === 'lab'
        ? <AssetLab key={editor.appearance.figure} figureId={editor.appearance.figure}
            baseLayers={characterLayers(editor.appearance)} />
        : page === 'home' ? <Home editor={roomEditor} layers={layers} wardrobe={wardrobe} appearance={editor.appearance} />
          : <Salon editor={editor} layers={layers} outfit={wardrobe.current} wardrobe={wardrobe} />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
