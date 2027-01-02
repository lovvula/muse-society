import { Coins, Gem, House, Scissors, ShoppingBag } from 'lucide-react'
import type { MouseEvent, ReactNode } from 'react'

export const brandLogo = new URL('../../assets/Muse_Society_Brand_Identity_v1.1/logos/muse-society-inverted.svg', import.meta.url).href

type GamePage = 'home' | 'salon'

export function Balances({ coins, gems }: { coins: number; gems: number }) {
  return <div className="balances" aria-label="Баланс">
    <span className="balance"><span className="coin-symbol"><Coins size={15} aria-hidden="true" /></span>{coins} Coins</span>
    <span className="balance"><span className="gem-symbol"><Gem size={17} aria-hidden="true" /></span>{gems} Gems</span>
  </div>
}

export function SiteHeader({ page, profile, tools, onNavigate }: {
  page: GamePage | 'lab'; profile?: ReactNode; tools?: ReactNode; onNavigate?: (page: GamePage) => void
}) {
  function navigate(event: MouseEvent<HTMLAnchorElement>, next: GamePage) {
    if (!onNavigate) return
    event.preventDefault()
    onNavigate(next)
  }
  return <header className="site-header">
    <a className="wordmark" href="#salon" aria-label="Muse Society — в салон" onClick={event => navigate(event, 'salon')}>
      <img src={brandLogo} alt="Muse Society" width="672" height="310" />
    </a>
    {profile}
    <nav className="top-nav" aria-label="Главное меню">
      <a href="#home" aria-current={page === 'home' ? 'page' : undefined} onClick={event => navigate(event, 'home')}>
        <House size={19} aria-hidden="true" /><span>Мой дом</span>
      </a>
      <a href="#salon" aria-current={page === 'salon' ? 'page' : undefined} onClick={event => navigate(event, 'salon')}>
        <Scissors size={19} aria-hidden="true" /><span>Салон красоты</span>
      </a>
      <button type="button" disabled title="В разработке"><ShoppingBag size={19} aria-hidden="true" /><span>Бутики</span></button>
    </nav>
    <Balances coins={2000} gems={50} />
    {tools}
  </header>
}
