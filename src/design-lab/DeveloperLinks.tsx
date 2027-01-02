import { FlaskConical, Palette } from 'lucide-react'
import './developerLinks.css'

export default function DeveloperLinks({ assetCurrent, designCurrent }: { assetCurrent?: boolean; designCurrent?: boolean }) {
  return <nav className="developer-links" aria-label="Инструменты разработчика">
    <a className="lab-link" href="#asset-lab" aria-current={assetCurrent ? 'page' : undefined} title="Asset Lab">
      <FlaskConical size={18} aria-hidden="true" /><span>Asset Lab</span>
    </a>
    <a className="lab-link" href="#design-lab" aria-current={designCurrent ? 'page' : undefined} title="Design Lab">
      <Palette size={18} aria-hidden="true" /><span>Design Lab</span>
    </a>
  </nav>
}
