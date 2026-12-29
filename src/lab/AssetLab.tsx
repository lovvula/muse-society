import { useState } from 'react'
import {
  Crosshair, Download, Eye, EyeOff, FlaskConical, Grid3X3, ImagePlus, Layers3, Trash2,
} from 'lucide-react'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import { figures, portraitReference } from '../character/figures.ts'
import { cameras, canvas, layerOrder, rasterLayer, slotLabels, slots } from '../character/model.ts'
import type { Landmark, Layer, Slot } from '../character/model.ts'
import { exportLayout } from './layout.ts'

const gridX = Array.from({ length: 7 }, (_, index) => (index + 1) * 128)
const gridY = Array.from({ length: 11 }, (_, index) => (index + 1) * 128)
const gridPath = [...gridX.map((x) => `M${x} 0v${canvas.height}`), ...gridY.map((y) => `M0 ${y}h${canvas.width}`)].join(' ')

function Grid() {
  return (
    <g className="lab-grid" aria-hidden="true">
      <rect x={0} y={0} width={canvas.width} height={canvas.height} />
      <path d={gridPath} />
      {gridX.map((x) => <text key={x} x={x + 5} y={24}>{x}</text>)}
      {gridY.map((y) => <text key={y} x={7} y={y - 6}>{y}</text>)}
    </g>
  )
}

function Landmarks({ points, highlighted }: { points: readonly Landmark[]; highlighted: string }) {
  return (
    <g className="lab-landmarks">
      {points.map(({ id, label, x, y, estimated }) => (
        <circle key={id} cx={x} cy={y} r={id === highlighted ? 11 : 5}
          className={id === highlighted ? 'highlighted' : undefined}>
          <title>{label} · {x}, {y}{estimated ? ' (прибл.)' : ''}</title>
        </circle>
      ))}
    </g>
  )
}

async function loadRaster(file: File) {
  if (!/\.(png|webp|jpe?g)$/i.test(file.name)) throw new Error('Поддерживаются PNG, WebP и JPEG.')
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Файл недоступен.'))
    reader.readAsDataURL(file)
  })
  const image = new Image()
  image.src = src
  await image.decode()
  return { src, file: file.name, width: image.naturalWidth, height: image.naturalHeight }
}

function NumberField({
  label, value, setValue, step = 1, min, max,
}: {
  label: string; value: number; setValue: (value: number) => void; step?: number; min?: number; max?: number
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="lab-field">
      <span>{label}</span>
      <input type="number" value={draft ?? value} step={step} min={min} max={max}
        onChange={(event) => {
          const next = event.currentTarget.valueAsNumber
          setDraft(event.currentTarget.value)
          if (Number.isFinite(next) && next >= (min ?? -Infinity) && next <= (max ?? Infinity)) setValue(next)
        }}
        onBlur={() => setDraft(null)}
      />
    </label>
  )
}

export function AssetLab({ figureId, baseLayers }: { figureId: string; baseLayers: readonly Layer[] }) {
  const figure = figures.find(({ id }) => id === figureId) ?? figures[0]
  const [layers, setLayers] = useState<Layer[]>(() => [...baseLayers, portraitReference])
  const [selectedId, setSelectedId] = useState(layers[0].id)
  const [grid, setGrid] = useState(true)
  const [points, setPoints] = useState(true)
  const [landmark, setLandmark] = useState('')
  const [closeUp, setCloseUp] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const active = layers.find(({ id }) => id === selectedId) ?? layers[0]
  const isImported = active.id.startsWith('lab-')

  function updateLayer(id: string, patch: Partial<Layer>) {
    setLayers((existing) => existing.map((layer) => layer.id === id ? { ...layer, ...patch } : layer))
  }

  async function addFiles(files: File[]) {
    if (!files.length) return
    setBusy(true)
    const results = await Promise.allSettled(files.map(async (file) => {
      const art = await loadRaster(file)
      return rasterLayer(`lab-${crypto.randomUUID()}`, file.name, 'accessories', art.src, art.file,
        { x: 0, y: 0, width: art.width, height: art.height })
    }))
    const imported = results.flatMap((result) => result.status === 'fulfilled' ? [result.value] : [])
    if (imported.length) {
      setLayers((existing) => [...existing, ...imported])
      setSelectedId(imported.at(-1)!.id)
    }
    const failed = files.filter((_, index) => results[index].status === 'rejected')
    setMessage(failed.length ? `Не удалось открыть: ${failed.map(({ name }) => name).join(', ')}.` : '')
    setBusy(false)
  }

  async function setMask(file: File | undefined, id: string) {
    if (!file) return
    setBusy(true)
    try {
      const art = await loadRaster(file)
      updateLayer(id, { mask: { ...art, x: 0, y: 0 } })
      setMessage('')
    } catch {
      setMessage('Не удалось открыть альфа-маску.')
    } finally {
      setBusy(false)
    }
  }

  function downloadLayout() {
    const json = JSON.stringify(exportLayout(figure.id, figure.landmarks, layers), null, 2)
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'muse-society-layout.json'
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setMessage('Настройки координат экспортированы.')
  }

  return (
    <main className="lab-layout">
      <header className="lab-heading">
        <div className="panel-title">
          <FlaskConical size={26} strokeWidth={1.4} />
          <div><h1>Asset Lab</h1><p>Проверка графических слоёв и точек совмещения</p></div>
        </div>
        <button type="button" className="primary-button" onClick={downloadLayout}>
          <Download size={18} /> Экспорт JSON
        </button>
      </header>
      <div className="lab-workspace">
        <section className="lab-preview" aria-label="Предпросмотр слоёв">
          <div className="lab-toolbar">
            <label className="lab-toggle"><Grid3X3 size={15} /><input type="checkbox" checked={grid}
              onChange={(event) => setGrid(event.target.checked)} /> Сетка</label>
            <label className="lab-toggle"><Crosshair size={15} /><input type="checkbox" checked={points}
              onChange={(event) => setPoints(event.target.checked)} /> Ориентиры</label>
            <label className="lab-toggle"><input type="checkbox" checked={closeUp}
              onChange={(event) => setCloseUp(event.target.checked)} /> Крупный план</label>
          </div>
          <div className="lab-canvas">
            <CharacterRenderer className="lab-character" layers={layers}
              frame={closeUp ? cameras.close : canvas} underlay={grid && <Grid />}
              label="Совмещение слоёв персонажа">
              {points && <Landmarks points={figure.landmarks} highlighted={landmark} />}
            </CharacterRenderer>
          </div>
          <div className="lab-canvas-footer">
            <span>1024 × 1536 px · начало слева вверху</span>
            <label className="lab-landmark-picker">
              <span className="visually-hidden">Выделить ориентир</span>
              <select value={landmark} onChange={(event) => {
                setLandmark(event.target.value)
                if (event.target.value) setPoints(true)
              }}>
                <option value="">Выделить ориентир</option>
                {figure.landmarks.map(({ id, label, x, y, estimated }) => (
                  <option key={id} value={id}>{label} ({x}, {y}){estimated ? ' ≈' : ''}</option>
                ))}
              </select>
            </label>
          </div>
        </section>
        <section className="lab-inspector" aria-label="Настройки слоёв">
          <div className="lab-layers-heading">
            <h2><Layers3 size={18} /> Слои</h2>
            <label className="upload-button">
              <ImagePlus size={17} /> Загрузить
              <input type="file" multiple disabled={busy} accept=".png,.webp,.jpg,.jpeg"
                aria-label="Загрузить графические слои"
                onChange={(event) => {
                  void addFiles(Array.from(event.currentTarget.files ?? []))
                  event.currentTarget.value = ''
                }} />
            </label>
          </div>
          <ul className="lab-layer-list">
            {layers.map((layer) => (
              <li key={layer.id} className={active.id === layer.id ? 'selected-layer' : undefined}>
                <button type="button" className="layer-select" aria-pressed={active.id === layer.id}
                  onClick={() => setSelectedId(layer.id)}>
                  <span>{layer.label}</span><small>{slotLabels[layer.slot]}</small>
                </button>
                <button type="button" className="icon-button"
                  aria-label={`${layer.visible ? 'Скрыть' : 'Показать'}: ${layer.label}`}
                  title={layer.visible ? 'Скрыть' : 'Показать'} onClick={() => updateLayer(layer.id, { visible: !layer.visible })}>
                  {layer.visible ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
              </li>
            ))}
          </ul>
          <div className="lab-layer-fields" key={active.id}>
            <h2>{active.label}</h2>
            {active.id === portraitReference.id && (
              <p className="lab-help">Приблизительное совмещение по глазам. Портрет содержит собственные волосы и плечи.</p>
            )}
            <label className="lab-field"><span>Графический слот</span>
              <select value={active.slot} onChange={(event) => updateLayer(active.id, { slot: event.target.value as Slot, order: undefined })}>
                {slots.map((slot) => <option key={slot} value={slot}>{slotLabels[slot]}</option>)}
              </select>
            </label>
            <div className="number-fields">
              <NumberField label="X, px" value={active.x} setValue={(x) => updateLayer(active.id, { x })} step={0.1} />
              <NumberField label="Y, px" value={active.y} setValue={(y) => updateLayer(active.id, { y })} step={0.1} />
              <NumberField label="Масштаб" value={active.scale} setValue={(scale) => updateLayer(active.id, { scale })} step={0.001} min={0.001} />
              <NumberField label="Порядок" value={layerOrder(active)} setValue={(order) => updateLayer(active.id, { order })} />
            </div>
            <label className="lab-field">
              <span>Непрозрачность <span aria-hidden="true">{Math.round(active.opacity * 100)}%</span></span>
              <input type="range" min={0} max={100} value={Math.round(active.opacity * 100)}
                onChange={(event) => updateLayer(active.id, { opacity: Number(event.target.value) / 100 })} />
            </label>
            <div className="lab-tint">
              <label className="lab-toggle"><input type="checkbox" checked={Boolean(active.tint)}
                onChange={(event) => updateLayer(active.id, { tint: event.target.checked ? '#ffffff' : undefined })} /> Тонирование</label>
              {active.tint && <input type="color" aria-label="Цвет тонирования" value={active.tint}
                onChange={(event) => updateLayer(active.id, { tint: event.target.value })} />}
            </div>
            <div className="lab-layer-actions">
              <label className="upload-button">
                {active.mask ? 'Заменить альфа-маску' : 'Загрузить альфа-маску'}
                <input type="file" accept=".png,.webp" disabled={busy} aria-label="Загрузить альфа-маску"
                  onChange={(event) => {
                    void setMask(event.currentTarget.files?.[0], active.id)
                    event.currentTarget.value = ''
                  }} />
              </label>
              {active.mask && <button type="button" className="text-button"
                onClick={() => updateLayer(active.id, { mask: undefined })}>Убрать маску</button>}
              {isImported && <button type="button" className="icon-button" aria-label="Удалить загруженный слой"
                title="Удалить загруженный слой" onClick={() => {
                  setLayers((existing) => existing.filter(({ id }) => id !== active.id))
                  setSelectedId(layers[0].id)
                }}><Trash2 size={17} /></button>}
            </div>
            {active.mask && <p className="lab-help">Маска: {active.mask.file}</p>}
          </div>
          <p className="lab-status" role="status">{message}</p>
        </section>
      </div>
    </main>
  )
}
