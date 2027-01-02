import { useState } from 'react'
import { Check, Circle } from 'lucide-react'
import { jewelryCategories, jewelryKind } from '../wardrobe/catalog.ts'
import type { JewelryKind } from '../wardrobe/catalog.ts'
import type { useWardrobe } from '../wardrobe/useWardrobe.ts'
import { artwork } from '../wardrobe/artwork.ts'

export function JewelryPanel({ wardrobe }: { wardrobe: ReturnType<typeof useWardrobe> }) {
  const [category, setCategory] = useState<JewelryKind>('earrings')
  const items = [...wardrobe.inventory.values()].filter(item => item.category === 'jewelry' && jewelryKind(item) === category)
  return <>
    <nav className="face-tabs jewelry-tabs" aria-label="Категории украшений">
      {jewelryCategories.map(([id, label]) => <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}>{label}</button>)}
    </nav>
    <div className="appearance-choices">
      {!items.length && <p className="asset-note">В этой категории пока нет украшений. Новые украшения появятся после добавления графических ассетов.</p>}
      <div className="choice-grid">
        {items.map(item => <button key={item.id} className="choice" type="button" aria-pressed={wardrobe.current.includes(item.id)}
          aria-label={(wardrobe.current.includes(item.id) ? 'Снять ' : 'Надеть ') + item.name} onClick={() => wardrobe.toggle(item.id)}>
          {!item.temporary && <span className="choice-art"><img src={artwork(item.thumbnail)} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /></span>}
          <span className="choice-name">{item.name}{item.temporary ? ' · ранее приобретено' : ''}</span>
          {wardrobe.current.includes(item.id) ? <Check size={14} /> : <Circle size={14} />}
        </button>)}
      </div>
      {items.some(item => item.temporary) && <p className="asset-note">Существующие украшения сохранены для совместимости. Новая графика не добавлялась.</p>}
      {wardrobe.failed && <p role="alert" className="asset-note">Не удалось сохранить украшения. Нажми «Сохранить изменения», чтобы повторить.</p>}
    </div>
  </>
}
