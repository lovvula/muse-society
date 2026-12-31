import { hairstyleLayers } from './artwork.ts'
import { classicHasModularBase, classicLegacyHair, figures } from './figures.ts'
import { accessories } from '../wardrobe/catalog.ts'
import { itemLayers, outfitFootPose, outfitLayers } from '../wardrobe/artwork.ts'
import type { Outfit } from '../wardrobe/model.ts'
import type { Frame, Layer, Slot } from './model.ts'

export type Choice = {
  id: string
  label: string
  swatch?: string
  group?: string
  available?: true
  figures?: readonly string[]
  layers?: readonly Layer[]
  replaces?: readonly Slot[]
}

type CatalogGroup = {
  label: string
  defaultId: string
  choices: readonly Choice[]
  crop?: Frame
}

function future(...labels: string[]): Choice[] {
  return labels.map((label, index) => ({ id: `pending-${index + 1}`, label }))
}

function swatches(colors: string[], names: string[], selected: number): Choice[] {
  return colors.map((swatch, index) => ({
    id: index === selected ? 'original' : `pending-${index + 1}`,
    label: names[index],
    swatch,
    available: index === selected ? true : undefined,
  }))
}

function originalGroup(label: string, originalLabel: string, crop: Frame, options: string[]): CatalogGroup {
  return {
    label, defaultId: 'original', crop,
    choices: [{ id: 'original', label: originalLabel, available: true }, ...future(...options)],
  }
}

const frecklesPattern = [
  [482, 154, 0.9, 0.42], [484, 160, 1.3, 0.5], [488, 156, 1.4, 0.65],
  [491, 163, 1.2, 0.65], [493, 158, 1, 0.44], [496, 155, 1, 0.6],
  [499, 161, 1.25, 0.61], [502, 158, 0.8, 0.51], [505, 154, 1.1, 0.55],
  [508, 157, 1.2, 0.53], [511, 154, 0.9, 0.65], [514, 157, 1.1, 0.53],
  [518, 155, 0.9, 0.57], [522, 157, 1.15, 0.56], [526, 156, 0.9, 0.65],
  [530, 161, 1.15, 0.61], [533, 155, 1, 0.54], [536, 160, 1.4, 0.64],
  [539, 157, 0.85, 0.6], [543, 162, 1.3, 0.5], [546, 156, 1.3, 0.61],
  [550, 160, 0.8, 0.45], [486, 167, 1, 0.48], [496, 170, 1.2, 0.51],
  [533, 169, 1.15, 0.52], [542, 168, 0.8, 0.5],
]

function marks(id: string, slot: 'freckles' | 'moles', pattern: number[][], opacity: number): Layer {
  return {
    id, label: slot === 'freckles' ? 'Пробный слой веснушек' : 'Пробный слой родинок',
    slot, x: 0, y: 0, scale: 1, width: 1024, height: 1536, visible: true, opacity,
    art: {
      kind: 'dots', color: slot === 'freckles' ? '#8e4d32' : '#714332',
      dots: pattern.map(([x, y, radius, alpha]) => ({ x, y, radius, opacity: alpha })),
    },
  }
}

const noExtra: Choice = { id: 'none', label: 'Без добавления', available: true }
export const hairFilters = [
  ['all', 'Все'], ['long', 'Длинные'], ['medium', 'Средние'], ['short', 'Короткие'], ['up', 'Собранные'],
] as const

const hairChoices = [
  { id: 'original', label: 'Исходные волны', group: 'long' },
  { id: 'long-straight', label: 'Длинные прямые', group: 'long' },
  { id: 'medium-waves', label: 'Мягкие волны', group: 'medium' },
  { id: 'short-bob', label: 'Короткое каре', group: 'short' },
  { id: 'up-bun', label: 'Высокий пучок', group: 'up' },
  { id: 'up-pony', label: 'Хвост', group: 'up' },
].map((choice): Choice => {
  const layers = classicHasModularBase ? hairstyleLayers('classic', choice.id, choice.label)
    : choice.id === 'original' ? [classicLegacyHair] : []
  return layers.length ? { ...choice, available: true, figures: ['classic'], layers } : choice
})

export const catalog = {
  accessories: {
    label: 'Аксессуары для волос', defaultId: 'none', crop: { x: 350, y: 0, width: 335, height: 335 },
    choices: [
      { id: 'none', label: 'Без аксессуаров', available: true },
      ...accessories.map(item => ({
        id: item.id, label: item.subcategory + ' «' + item.name + '»', available: true as const,
        layers: itemLayers(item),
      })),
    ],
  },
  figure: {
    label: 'Тип фигуры', defaultId: 'classic',
    choices: [{ id: 'classic', label: 'Базовая фигура', available: true }, ...future('Более плотная', 'Полная')],
  },
  skin: {
    label: 'Оттенок кожи', defaultId: 'original',
    choices: swatches(
      ['#fbe0d0', '#f7c9ae', '#f1b895', '#e3a276', '#cd8b62', '#a96243', '#744332'],
      ['Фарфоровый', 'Исходный оттенок', 'Персиковый', 'Тёплый', 'Золотистый', 'Медный', 'Тёмный'], 1,
    ),
  },
  face: originalGroup('Форма лица', 'Исходная форма', { x: 415, y: 46, width: 198, height: 198 },
    ['Круглая', 'Квадратная', 'Ромб']),
  brows: originalGroup('Форма бровей', 'Исходные', { x: 461, y: 102, width: 110, height: 35 },
    ['Изогнутые', 'С изломом', 'Прямые']),
  eyes: originalGroup('Форма глаз', 'Исходная', { x: 462, y: 119, width: 108, height: 36 },
    ['Круглые', 'Миндалевидные', 'Приподнятые']),
  lashes: originalGroup('Ресницы', 'Исходные', { x: 462, y: 117, width: 108, height: 36 },
    ['Естественные', 'Густые', 'Удлинённые']),
  iris: {
    label: 'Цвет глаз', defaultId: 'original',
    choices: swatches(
      ['#81909a', '#7b8161', '#67513b', '#a77a4b', '#493832', '#7d6d81'],
      ['Серые', 'Зелёные', 'Исходный цвет', 'Янтарные', 'Тёмные', 'Сиреневые'], 2,
    ),
  },
  nose: originalGroup('Форма носа', 'Исходная форма', { x: 469, y: 136, width: 93, height: 54 },
    ['Прямой', 'Вздернутый', 'Округлый', 'Узкий', 'Широкий']),
  lips: originalGroup('Форма губ', 'Исходная форма', { x: 468, y: 164, width: 94, height: 53 },
    ['Тонкие', 'Полные', 'Асимметричные', 'Кукольные', 'Сердечком']),
  freckles: {
    label: 'Веснушки', defaultId: 'none',
    choices: [
      noExtra,
      { id: 'light', label: 'Лёгкие', available: true, figures: ['classic'],
        layers: [marks('freckles-light', 'freckles', frecklesPattern, 0.53)] },
      { id: 'defined', label: 'Выраженные', available: true, figures: ['classic'],
        layers: [marks('freckles-defined', 'freckles', frecklesPattern, 1)] },
    ],
  },
  moles: {
    label: 'Родинки', defaultId: 'none',
    choices: [
      noExtra,
      { id: 'one', label: 'Одна', available: true, figures: ['classic'],
        layers: [marks('moles-one', 'moles', [[544, 181, 2.1, 0.76]], 1)] },
      { id: 'two', label: 'Две', available: true, figures: ['classic'],
        layers: [marks('moles-two', 'moles', [[544, 181, 2.1, 0.76], [486, 171, 1.75, 0.7]], 1)] },
    ],
  },
  hair: {
    label: 'Каталог причесок', defaultId: 'original', crop: { x: 335, y: 11, width: 344, height: 486 },
    choices: hairChoices,
  },
  hairColor: {
    label: 'Цвет волос', defaultId: 'original',
    choices: swatches(
      ['#e9d4b8', '#d2ad84', '#bd986d', '#a4795b', '#8e6554', '#694839', '#4d3025', '#352725', '#693a30'],
      ['Платиновый', 'Песочный', 'Исходный цвет', 'Медовый', 'Каштановый', 'Шатен', 'Шоколад', 'Эспрессо', 'Медный'], 2,
    ),
  },
} satisfies Record<string, CatalogGroup>

export type GroupId = keyof typeof catalog
export type Appearance = Record<GroupId, string>
export const groupIds = Object.keys(catalog) as GroupId[]

export function getGroup(id: GroupId): CatalogGroup {
  return catalog[id]
}

export function choiceAvailable(group: GroupId, choice: Choice, figureId: string) {
  if (!choice.available) return false
  if (group === 'figure') return figures.some(({ id }) => id === choice.id)
  return !choice.figures || choice.figures.includes(figureId)
}

export function characterLayers(appearance: Appearance, outfit: Outfit = []): Layer[] {
  const figure = figures.find(({ id }) => id === appearance.figure) ?? figures[0]
  const heelsBody = outfitFootPose(outfit) === 'heels' ? figure.heelsBody : undefined
  let layers = figure.layers.map(layer => heelsBody && layer.slot === 'body' ? heelsBody : layer)
  for (const id of groupIds) {
    const choice = getGroup(id).choices.find((option) => option.id === appearance[id])
    if (!choice || !choiceAvailable(id, choice, figure.id)) continue
    if (choice.replaces) layers = layers.filter((layer) => !choice.replaces?.includes(layer.slot))
    if (choice.layers) layers.push(...choice.layers)
  }
  return [...layers, ...outfitLayers(outfit)]
}
