import { StrictMode, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Coins, FlaskConical, Gem, House, Scissors, ShoppingBag } from 'lucide-react'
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
import './styles.css'

const player = 'i.m.ulyana'
const inventory = wardrobeInventory(player, import.meta.env.DEV)

function currentPage(): 'lab' | 'home' | 'salon' {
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
    const titles = { lab: 'Asset Lab', home: 'Мои апартаменты', salon: 'Салон красоты' }
    document.title = `Muse Society — ${titles[page]}`
  }, [page])

  return (
    <>
      <header className="site-header">
        <a className="wordmark" href="#salon" aria-label="Muse Society — в салон">
          <span>Muse<br />Society</span><span className="wordmark-star" aria-hidden="true">✦</span>
        </a>
        <div className="profile">
          <div className="profile-photo"><CharacterRenderer layers={layers} frame={cameras.profile} /></div>
          <span>{player}</span>
        </div>
        <nav className="top-nav" aria-label="Главное меню">
          <a href="#home" aria-current={page === 'home' ? 'page' : undefined}><House size={19} /><span>Мой дом</span></a>
          <a href="#salon" aria-current={page === 'salon' ? 'page' : undefined}>
            <Scissors size={19} /><span>Салон красоты</span>
          </a>
          <button type="button" disabled title="В разработке"><ShoppingBag size={19} /><span>Бутики</span></button>
        </nav>
        <div className="balances" aria-label="Баланс">
          <span className="balance"><span className="coin-symbol"><Coins size={15} /></span>2000 Coins</span>
          <span className="balance"><span className="gem-symbol"><Gem size={17} /></span>50 Gems</span>
        </div>
        <a className="lab-link" href="#asset-lab" aria-current={page === 'lab' ? 'page' : undefined}>
          <FlaskConical size={18} /><span>Asset Lab</span>
        </a>
      </header>
      {page === 'lab'
        ? <AssetLab key={editor.appearance.figure} figureId={editor.appearance.figure}
            baseLayers={characterLayers(editor.appearance)} />
        : page === 'home' ? <Home editor={roomEditor} layers={layers} wardrobe={wardrobe} appearance={editor.appearance} />
          : <Salon editor={editor} layers={layers} outfit={wardrobe.current} />}
    </>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
