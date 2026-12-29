import { useState } from 'react'
import {
  Check, Circle, Droplet, Ellipsis, Eye, Flower2, Heart, LockKeyhole, Maximize, Minimize,
  Paintbrush, Redo2, ScanFace, Shirt, Smile, Sparkles, Undo2, Waves,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import { characterLayers, choiceAvailable, getGroup, hairFilters } from '../character/catalog.ts'
import type { GroupId } from '../character/catalog.ts'
import { cameras } from '../character/model.ts'
import type { Layer } from '../character/model.ts'
import { selectChoice } from '../character/progress.ts'
import type { useEditor } from '../character/useEditor.ts'

const sectionButtons = [
  { id: 'body', label: 'Тело', Icon: Shirt, title: 'Выбери тип фигуры и оттенок кожи' },
  { id: 'appearance', label: 'Внешность', Icon: Smile, title: 'Настрой черты лица' },
  { id: 'hair', label: 'Прически', Icon: Waves, title: 'Выбери прическу и цвет волос' },
  { id: 'accessories', label: 'Аксессуары', Icon: Flower2, title: 'Выбери аксессуар для волос' },
] as const
type Section = typeof sectionButtons[number]['id']

const faceTabs = [
  { id: 'face', label: 'Лицо', Icon: ScanFace, groups: ['face'] },
  { id: 'eyes', label: 'Глаза', Icon: Eye, groups: ['brows', 'eyes', 'lashes', 'iris'] },
  { id: 'nose', label: 'Нос', Icon: Droplet, groups: ['nose'] },
  { id: 'lips', label: 'Губы', Icon: Heart, groups: ['lips'] },
  { id: 'features', label: 'Особенности', Icon: Sparkles, groups: ['freckles', 'moles'] },
] as const
type FaceTab = typeof faceTabs[number]['id']
type HairFilter = typeof hairFilters[number][0]
type Editor = ReturnType<typeof useEditor>

const icons: Partial<Record<GroupId, LucideIcon>> = {
  figure: Shirt, face: ScanFace, brows: Eye, eyes: Eye, lashes: Eye,
  nose: Droplet, lips: Heart, freckles: Sparkles, moles: Ellipsis, hair: Waves,
}

function ChoiceGroup({
  groupId, editor, filter = 'all',
}: { groupId: GroupId; editor: Editor; filter?: HairFilter }) {
  const group = getGroup(groupId)
  const options = group.choices.filter((choice) => filter === 'all' || choice.group === filter)
  const groupClass = options[0]?.swatch ? 'swatches'
    : groupId === 'figure' || groupId === 'hair' || groupId === 'face' || groupId === 'accessories' ? 'tall-choices'
      : groupId === 'nose' || groupId === 'lips' ? 'wide-choices' : 'small-choices'
  const Placeholder = icons[groupId] ?? Circle

  return (
    <fieldset className={`choice-group ${groupClass} ${groupId}-group`}>
      <legend>{group.label}</legend>
      <div className="choice-grid">
        {options.map((choice) => {
          const active = editor.appearance[groupId] === choice.id
          const enabled = choiceAvailable(groupId, choice, editor.appearance.figure)
          const previewLayers = enabled && (group.crop || groupId === 'figure')
            ? characterLayers(selectChoice(editor.appearance, groupId, choice.id)) : null
          return (
            <button
              key={choice.id} type="button" className="choice" disabled={!enabled}
              aria-pressed={active} aria-label={enabled ? choice.label : `${choice.label} · ожидает ассет`}
              title={enabled ? choice.label : `${choice.label} · ожидает ассет`}
              onClick={() => editor.choose(groupId, choice.id)}
            >
              {choice.swatch ? (
                <span className="swatch" style={{ backgroundColor: choice.swatch }} />
              ) : (
                <>
                  <span className="choice-art">
                    {previewLayers
                      ? <CharacterRenderer layers={previewLayers} frame={group.crop ?? cameras.full} />
                      : choice.id === 'none' ? <Circle size={25} /> : <Placeholder size={28} strokeWidth={1.3} />}
                  </span>
                  <span className="choice-name">{choice.label}</span>
                </>
              )}
              {active && <span className="choice-check"><Check size={12} strokeWidth={2.5} /></span>}
              {!enabled && <span className="choice-lock"><LockKeyhole size={12} /></span>}
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

export function Salon({ editor, layers }: { editor: Editor; layers: readonly Layer[] }) {
  const [section, setSection] = useState<Section>('body')
  const [faceTab, setFaceTab] = useState<FaceTab>('face')
  const [hairFilter, setHairFilter] = useState<HairFilter>('all')
  const [alternateCamera, setAlternateCamera] = useState(false)
  const currentSection = sectionButtons.find(({ id }) => id === section) ?? sectionButtons[0]
  const currentFace = faceTabs.find(({ id }) => id === faceTab) ?? faceTabs[0]
  const closeUp = section === 'body' ? alternateCamera : !alternateCamera
  const statusText = editor.status === 'error' ? 'Не удалось сохранить в этом браузере.'
    : editor.status === 'saved' ? 'Изменения сохранены'
      : editor.dirty ? 'Есть несохранённые изменения' : ''

  function showSection(id: Section) {
    setSection(id)
    setAlternateCamera(false)
  }

  return (
    <main className="salon-layout">
      <section className={`salon-stage ${closeUp ? 'is-close' : ''}`} aria-label="Примерочная">
        <div className="stage-backdrop" />
        {!closeUp && <div className="stage-shadow" aria-hidden="true" />}
        <CharacterRenderer
          className="stage-character"
          layers={layers}
          frame={closeUp ? cameras.close : cameras.full}
          label={closeUp ? 'Персонаж крупным планом' : 'Персонаж в полный рост'}
        />
        <nav className="section-picker" aria-label="Разделы салона">
          {sectionButtons.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={section === id} onClick={() => showSection(id)}>
              <Icon size={20} strokeWidth={1.6} /><span>{label}</span>
            </button>
          ))}
          <button type="button" disabled title="Макияж появится на следующем этапе">
            <Paintbrush size={20} strokeWidth={1.6} /><span>Макияж</span>
          </button>
        </nav>
        <div className="stage-controls">
          <div className="history-buttons">
            <button type="button" className="round-button" onClick={editor.undo} disabled={!editor.canUndo}
              title="Отменить" aria-label="Отменить"><Undo2 size={19} /></button>
            <button type="button" className="round-button" onClick={editor.redo} disabled={!editor.canRedo}
              title="Повторить" aria-label="Повторить"><Redo2 size={19} /></button>
          </div>
          <button type="button" className="round-button" onClick={() => setAlternateCamera(!alternateCamera)}
            title={closeUp ? 'В полный рост' : 'Приблизить'}
            aria-label={closeUp ? 'В полный рост' : 'Приблизить'}>
            {closeUp ? <Minimize size={17} /> : <Maximize size={17} />}
          </button>
        </div>
      </section>

      <section className="salon-panel" aria-labelledby="salon-title">
        <div className="panel-title">
          <Sparkles size={25} strokeWidth={1.3} aria-hidden="true" />
          <div><h1 id="salon-title">{currentSection.label}</h1><p>{currentSection.title}</p></div>
        </div>
        <div className="panel-content">
          {section === 'body' && (
            <>
              <ChoiceGroup groupId="figure" editor={editor} />
              <ChoiceGroup groupId="skin" editor={editor} />
            </>
          )}
          {section === 'appearance' && (
            <>
              <nav className="face-tabs" aria-label="Черты лица">
                {faceTabs.map(({ id, label, Icon }) => (
                  <button key={id} type="button" aria-pressed={faceTab === id} onClick={() => setFaceTab(id)}>
                    <Icon size={22} strokeWidth={1.55} /><span>{label}</span>
                  </button>
                ))}
              </nav>
              {currentFace.groups.map((groupId) => <ChoiceGroup key={groupId} groupId={groupId} editor={editor} />)}
            </>
          )}
          {section === 'hair' && (
            <>
              <nav className="hair-filters" aria-label="Длина и укладка">
                {hairFilters.map(([id, label]) => (
                  <button key={id} type="button" aria-pressed={hairFilter === id}
                    onClick={() => setHairFilter(id)}>{label}</button>
                ))}
              </nav>
              <ChoiceGroup groupId="hair" editor={editor} filter={hairFilter} />
              <ChoiceGroup groupId="hairColor" editor={editor} />
            </>
          )}
          {section === 'accessories' ? (
            <ChoiceGroup groupId="accessories" editor={editor} />
          ) : section === 'appearance' && faceTab === 'features' ? (
            <p className="asset-note"><Sparkles size={15} /> Веснушки и родинки — пробные слои для проверки редактора.</p>
          ) : (
            <p className="asset-note"><LockKeyhole size={14} /> Ячейки с замком ожидают отдельные ассеты.</p>
          )}
        </div>
        <footer className="panel-footer">
          <span className="save-status" role="status">{statusText}</span>
          <button type="button" className="primary-button" onClick={editor.save}>
            Сохранить изменения <Check size={18} />
          </button>
        </footer>
      </section>
    </main>
  )
}
