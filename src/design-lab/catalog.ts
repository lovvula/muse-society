import * as Icons from 'lucide-react'
import { wardrobeCategoryIcons } from '../wardrobe/CategoryIcons.tsx'
import { categoryLabels } from '../wardrobe/catalog.ts'
import type { Category } from '../wardrobe/catalog.ts'
import manifest from '../../assets/Muse_Society_Brand_Identity_v1.1/manifest.json'

export const sections = [
  ['overview', 'Overview', 'Концепция и принципы', Icons.House],
  ['brand', 'Brand Identity', 'Логотипы и фирменные знаки', Icons.Sparkles],
  ['colors', 'Colors', 'Палитра, состояния и тени', Icons.Palette],
  ['typography', 'Typography', 'Шрифты и текстовая иерархия', Icons.Type],
  ['buttons', 'Buttons', 'Действия и состояния', Icons.MousePointer2],
  ['icons', 'Icons', 'Функциональные и фирменные знаки', Icons.Shapes],
  ['components', 'Components', 'Контролы, карточки и панели', Icons.Layers3],
  ['notifications', 'Notifications', 'Статусы и подтверждения', Icons.MessageSquare],
  ['layout', 'Layout', 'Размеры, сетка и скругления', Icons.LayoutGrid],
  ['motion', 'Motion', 'Появление и переходы', Icons.Waves],
  ['patterns', 'Patterns', 'Сценарии игровых экранов', Icons.PanelsTopLeft],
] as const
export type Section = typeof sections[number][0]

export const brandRoot = 'assets/Muse_Society_Brand_Identity_v1.1/'
const originals = import.meta.glob<string>(
  '../../assets/Muse_Society_Brand_Identity_v1.1/**/*.{svg,png,ico}',
  { eager: true, import: 'default', query: '?url&no-inline' },
)
export function brandUrl(file: string) { return originals['../../' + brandRoot + file] }
export const primaryLogo = 'logos/muse-society-plum.svg'
const brandGuidelines = [
  ['logos/muse-society-plum', 'Основной логотип', 'Шапки на светлом фоне, экран приветствия и входа. Сохраняйте свободное пространство и пропорции.', 'light'],
  ['logos/muse-society-inverted', 'Инвертированный логотип', 'Тёмная шапка игры и другие тёмные поверхности. Используйте готовую инверсию.', 'dark'],
  ['monograms/ms-plum', 'Монограмма MS · сливовая', 'Компактная подпись на светлом фоне. Для приветствия используйте полный знак.', 'light'],
  ['monograms/ms-light', 'Монограмма MS · светлая', 'Компактная подпись на тёмном фоне. Сохраняйте исходный контур.', 'dark'],
  ['icons/ms-icon-plum', 'Квадратная иконка · сливовая', 'Плитки и ярлыки. Собственный квадратный фон входит в знак.', 'light'],
  ['icons/ms-icon-pink', 'Квадратная иконка · розовая', 'Плитки и ярлыки на контрастной поверхности. Сохраняйте квадратный формат.', 'light'],
  ['elements/sparkle', 'Звёздочка', 'Одиночный акцент, разделитель или индикатор загрузочного экрана.', 'light'],
  ['elements/heart', 'Сердечко', 'Избранное и социальные механики. В интерактивном контроле добавляйте доступное имя.', 'light'],
  ['elements/orbit', 'Орбита', 'Баннеры, коллекции и промоматериалы. Оставляйте место вокруг контура.', 'light'],
  ['elements/pixel-cursor', 'Пиксельный курсор', 'Обучение и декоративные материалы. Сохраняйте форму и пропорции.', 'light'],
  ['favicon/favicon', 'Favicon', 'Вкладки браузера и ярлыки. Выбирайте готовый экспорт нужного размера.', 'light'],
] as const
export const brandAssets = brandGuidelines.map(([name, label, use, background]) => {
  const { svg, png } = manifest.assets.find(asset => asset.name === name)!
  return { id: name.replace('/', '-'), label, use, background, svg, png }
})
export const faviconFiles = Object.keys(originals).map(file => file.slice(6 + brandRoot.length))
  .filter(file => file.startsWith('favicon/') && file !== 'favicon/favicon.svg')
  .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))

type Token = readonly [name: string, use: string]
export const colors: readonly (readonly [string, readonly Token[]])[] = [
  ['Основные', [['--plum', 'Сливовый текст и иконки'], ['--wine', 'Основное действие и выбор'], ['--surface-cream', 'Кремовая основа карточек']]],
  ['Второстепенные', [['--rose', 'Дополнительный розовый'], ['--cream', 'Исторический кремовый'], ['--line', 'Контур и разделители'], ['--header-line', 'Нижняя граница шапки']]],
  ['Текст', [['--text', 'Основной текст страницы'], ['--muted', 'Подписи и вспомогательный текст'], ['--header-text', 'Текст тёмной шапки'], ['--panel-text', 'Текст панели'], ['--panel-muted', 'Подписи панели'], ['--panel-on-accent', 'Текст активного фильтра']]],
  ['Поверхности', [['--page-bg', 'Пудровый фон страницы'], ['--panel-card-bg', 'Карточки и вторичные действия'], ['--panel-control-bg', 'Поля ввода'], ['--panel-menu-bg', 'Выпадающее меню'], ['--panel-line', 'Разделители панели'], ['--panel-card-line', 'Контур карточки'], ['--panel-secondary-border', 'Контур вторичной кнопки']]],
  ['Интерактивные состояния', [
    ['--panel-accent', 'Основная кнопка и активный фильтр'], ['--panel-accent-hover', 'Наведение на основную кнопку'], ['--panel-accent-active', 'Нажатие основной кнопки'],
    ['--panel-soft-bg', 'Наведение на вторичную кнопку'], ['--panel-secondary-hover-border', 'Контур вторичной кнопки при наведении'], ['--panel-secondary-active', 'Нажатие вторичной кнопки'],
    ['--panel-card-hover', 'Наведение на карточку'], ['--panel-card-hover-border', 'Контур карточки при наведении'], ['--panel-selection', 'Фон выбранной карточки'],
    ['--panel-hover', 'Наведение на фильтр'], ['--focus-ring', 'Клавиатурный фокус'], ['--header-focus-ring', 'Клавиатурный фокус в шапке'],
  ]],
  ['Функциональные', [['--panel-success', 'Успешное сохранение'], ['--panel-error', 'Ошибка сохранения'], ['--panel-scroll-thumb', 'Ползунок каталога'], ['--coins-text', 'Иконка Coins'], ['--coins-line', 'Контур Coins'], ['--gems-text', 'Иконка Gems']]],
  ['Градиенты', [['--header-surface', 'Шапка игры'], ['--panel-surface', 'Фон игровых панелей'], ['--salon-surface', 'Фон панели салона'], ['--salon-primary', 'Главное действие салона и Asset Lab'], ['--salon-primary-hover', 'Наведение на главное действие салона'], ['--salon-selection', 'Выбранная вкладка салона'], ['--coins-surface', 'Золотой фон Coins']]],
  ['Тени', [['--lift', 'Поднятая поверхность или меню'], ['--header-shadow', 'Тень под шапкой']]],
]

export const dimensions = [
  ['--panel-space', 'Интервал в панели'], ['--panel-padding', 'Внутренний отступ панели'],
  ['--panel-primary-height', 'Основная кнопка'], ['--panel-secondary-height', 'Вторичная кнопка'], ['--panel-close-size', 'Кнопка закрытия'],
  ['--panel-radius', 'Скругление панели'], ['--panel-card-radius', 'Скругление карточки'],
  ['--panel-control-radius', 'Скругление контрола'], ['--panel-pill-radius', 'Скругление фильтра'],
  ['--panel-icon-size', 'Размер иконки'], ['--panel-icon-stroke', 'Толщина линий иконки'],
] as const

const iconUses = {
  House: 'Дом / режим комнаты', Scissors: 'Салон красоты', ShoppingBag: 'Бутики', Coins: 'Баланс Coins', Gem: 'Баланс Gems / украшения',
  Check: 'Выбор / сохранение', AlertCircle: 'Ошибка', CheckCircle2: 'Сохранено', Search: 'Поиск', X: 'Закрыть / очистить',
  ChevronDown: 'Раскрыть список', Bookmark: 'Сохранить образ', RotateCcw: 'Сбросить наряд', Trash2: 'Удалить образ или слой',
  Shirt: 'Гардероб / тип фигуры', Smile: 'Внешность', Waves: 'Причёски', Flower2: 'Аксессуары', ScanFace: 'Форма лица',
  Eye: 'Глаза / показать слой', EyeOff: 'Скрыть слой', Droplet: 'Нос', Heart: 'Губы', Sparkles: 'Особенности лица',
  Ellipsis: 'Родинки', LockKeyhole: 'Вариант недоступен', Circle: 'Без аксессуара', Paintbrush: 'Изменения внешности',
  Undo2: 'Отменить действие', Redo2: 'Повторить действие', Maximize: 'Приблизить', Minimize: 'Отдалить',
  Armchair: 'Мебель / интерьер', Frame: 'Декор', Grid2X2: 'Все категории', LampFloor: 'Освещение', PackageOpen: 'Инвентарь',
  Sprout: 'Растения', SwatchBook: 'Текстиль', Wallpaper: 'Отделка', PackagePlus: 'Убрать все предметы', PackageMinus: 'Убрать предмет',
  ArrowDown: 'На слой ниже', ArrowUp: 'На слой выше', BringToFront: 'На передний план', SendToBack: 'На задний план',
  FlipHorizontal2: 'Отразить по горизонтали', Lightbulb: 'Включить или выключить свет',
  FlaskConical: 'Asset Lab', Grid3X3: 'Сетка слоёв', Crosshair: 'Показать ориентиры', Download: 'Скачать разметку',
  ImagePlus: 'Загрузить слой', Layers3: 'Слои графики',
} as const satisfies Partial<Record<keyof typeof Icons, string>>

export const functionalIcons = (Object.keys(iconUses) as (keyof typeof iconUses)[])
  .map(name => ({ name, use: iconUses[name], Icon: Icons[name] }))
export const wardrobeIcons = (Object.keys(wardrobeCategoryIcons) as Category[])
  .map(id => ({ name: wardrobeCategoryIcons[id].name, use: categoryLabels[id], Icon: wardrobeCategoryIcons[id] }))

export const examples = {
  typography: [
    ['headings', 'Заголовки H1–H6', 'Georgia Times New Roman serif заголовок салона панели H1 H2 H3 H4 H5 H6'],
    ['body-text', 'Основной текст и подписи', 'Segoe UI Arial sans-serif шрифт начертание line-height подпись'],
  ],
  buttons: [
    ['actions', 'Основные и второстепенные кнопки', 'PanelAction primary secondary default hover active focus disabled loading загрузка нажатие фокус'],
    ['round', 'Круглые кнопки управления', 'RoomButton round-button undo redo переключатель selected'],
  ],
  components: [
    ['inputs', 'Поля ввода и поиск', 'PanelSearch input select переключатель Asset Lab'],
    ['clothing', 'Карточки одежды', 'WardrobePanel CatalogCard гардероб название образа'],
    ['furniture', 'Карточки интерьера и скроллбар', 'Inventory GamePanel CatalogViewport scrollbar каталог предметов'],
    ['salon-cards', 'Карточки салона красоты', 'ChoiceGroup choice внешность прически веснушки салон selected disabled'],
    ['balances', 'Coins и Gems', 'Balances баланс валюты'],
  ],
  notifications: [
    ['save-notice', 'Успех и ошибка сохранения', 'SaveNotice useSaveNotice success error toast уведомление'],
    ['confirmation', 'Подтверждение действия', 'InteriorFooter модальное окно dialog Escape отмена'],
  ],
  layout: [['geometry', 'Отступы, размеры и скругления', 'spacing gap padding radius кнопка поиск grid сетка 900 700 820 460']],
  motion: [
    ['reveal', 'Появление панели и уведомления', 'animation transition reduced motion fade появление исчезновение'],
    ['menu-motion', 'Меню и переходы кнопок', 'CategoryFilters details hover active Escape раскрытие'],
  ],
  patterns: [
    ['wardrobe', 'Панель гардероба', 'WardrobePanel одежда образ состав'],
    ['interior', 'Панель интерьера и каталог предметов', 'Inventory мебель CatalogViewport прокрутка'],
    ['filters', 'Панель фильтрации', 'CategoryFilters PanelNavigation PanelSearch вкладки select фильтр'],
    ['product', 'Карточка товара', 'CatalogCard предмет цена коллекция бейдж'],
    ['dialog', 'Диалог подтверждения', 'InteriorFooter modal окно отмена'],
    ['navigation', 'Верхняя навигация', 'SiteHeader баланс меню дом салон'],
  ],
} as const
