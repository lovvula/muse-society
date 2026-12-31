import { useState } from 'react'
import { Bookmark, Check, RotateCcw, Trash2, Undo2, X } from 'lucide-react'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import { characterLayers } from '../character/catalog.ts'
import type { Appearance } from '../character/catalog.ts'
import { cameras, rasterLayer, slotLabels } from '../character/model.ts'
import { artwork } from './artwork.ts'
import { categories } from './catalog.ts'
import type { Category, Garment } from './catalog.ts'
import { maxNameLength, sameOutfit } from './model.ts'
import type { useWardrobe } from './useWardrobe.ts'
import './wardrobe.css'

type Props = {
  wardrobe: ReturnType<typeof useWardrobe>
  appearance: Appearance
  category: Category
  selectCategory: (category: Category) => void
  close: () => void
  left: boolean
}

const square = { x: 0, y: 0, width: 128, height: 128 }

function Thumbnail({ item }: { item: Garment }) {
  const image = rasterLayer(item.id, item.name, item.slot, artwork(item.thumbnail), item.thumbnail, square)
  return <CharacterRenderer frame={square} layers={[{ ...image, tint: item.thumbnailTint }]} />
}

export function WardrobePanel({ wardrobe, appearance, category, selectCategory, close, left }: Props) {
  const [saved, setSaved] = useState(false)
  const [name, setName] = useState('')
  const [naming, setNaming] = useState(false)
  const { current, previous, looks, wear, inventory } = wardrobe
  const items = [...inventory.values()].filter(item => item.category === category)

  return (
    <aside className={left ? 'wardrobe wardrobe-left' : 'wardrobe'} aria-label="Гардероб">
      <header>
        <h2>Гардероб</h2>
        <button className="home-tool" onClick={close} aria-label="Закрыть гардероб"><X size={20} /></button>
      </header>
      <div className="closet-tabs">
        <button aria-pressed={!saved} onClick={() => setSaved(false)}>Мои вещи</button>
        <button aria-pressed={saved} onClick={() => setSaved(true)}>Образы · {looks.length}</button>
      </div>
      <div className="closet-scroll" key={saved ? 'saved' : 'items'}>
        {saved ? (
          <div className="looks">
            {!looks.length && <p>Сохрани наряд, чтобы примерить его снова.</p>}
            {looks.map(look => (
              <div className="look" key={look.id}>
                <button aria-label={'Примерить образ «' + look.name + '»'} aria-pressed={sameOutfit(current, look.outfit)}
                  onClick={() => wear(look.outfit)}>
                  <CharacterRenderer frame={cameras.full} layers={characterLayers(appearance, look.outfit)} />
                  <span>{look.name}</span>
                  {sameOutfit(current, look.outfit) && <Check size={16} />}
                </button>
                <button className="home-tool" aria-label={'Удалить образ «' + look.name + '»'}
                  onClick={() => wardrobe.removeLook(look.id)}><Trash2 size={16} /></button>
              </div>
            ))}
          </div>
        ) : (
          <>
            <div className="closet-categories" role="group" aria-label="Категории одежды">
              {categories.map(id => (
                <button key={id} aria-pressed={id === category} onClick={() => selectCategory(id)}>
                  {slotLabels[id]}
                  {current.some(itemId => inventory.get(itemId)?.category === id) && <Check size={12} />}
                </button>
              ))}
            </div>
            <div className="garments" key={category}>
              {items.map(item => {
                const worn = current.includes(item.id)
                const action = (worn ? 'Снять ' : 'Надеть ') + item.name
                return (
                  <button key={item.id} aria-pressed={worn} aria-label={action} title={action}
                    onClick={() => wardrobe.toggle(item.id)}>
                    <Thumbnail item={item} />
                    <span>{item.name}</span>
                    {item.limited && <small className="garment-collection">{item.collection} · Лимитированный</small>}
                    {worn && <i><Check size={14} /></i>}
                  </button>
                )
              })}
            </div>
            {!items.length && <p>В этой категории пока нет вещей.</p>}
            {items.some(item => item.temporary) && <small>Временная графика</small>}
          </>
        )}
      </div>
      <footer>
        <div className="outfit-actions">
          <button disabled={!previous} onClick={() => previous && wear(previous)}>
            <Undo2 size={15} /> Предыдущий
          </button>
          <button disabled={!current.length} onClick={() => wear([])}><RotateCcw size={14} /> Сбросить</button>
        </div>
        {naming ? (
          <form onSubmit={event => {
            event.preventDefault()
            if (!name.trim()) return
            wardrobe.saveLook(name)
            setName('')
            setNaming(false)
            setSaved(true)
          }} onKeyDown={event => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setNaming(false)
            }
          }}>
            <input autoFocus aria-label="Название образа" placeholder="Название образа" maxLength={maxNameLength}
              value={name} onChange={event => setName(event.target.value)} />
            <button type="submit" className="primary-button" disabled={!name.trim()} aria-label="Сохранить">
              <Check size={17} />
            </button>
            <button type="button" className="home-tool" aria-label="Отменить сохранение" onClick={() => setNaming(false)}>
              <X size={16} />
            </button>
          </form>
        ) : (
          <button className="primary-button" onClick={() => setNaming(true)}>
            <Bookmark size={16} /> Сохранить образ
          </button>
        )}
        {wardrobe.failed && <div role="alert">Не удалось записать изменения. <button onClick={wardrobe.retry}>Повторить</button></div>}
      </footer>
    </aside>
  )
}
