import type { Landmark } from './model.ts'

// Coordinates read from the masters. Side names refer to the viewer.
export const bodyLandmarks: readonly Landmark[] = [
  { id: 'eye-left', label: 'Глаз слева', x: 484, y: 135 },
  { id: 'eye-right', label: 'Глаз справа', x: 540, y: 134 },
  { id: 'brow-left', label: 'Бровь слева', x: 487, y: 118 },
  { id: 'brow-right', label: 'Бровь справа', x: 541, y: 117 },
  { id: 'nose', label: 'Кончик носа', x: 515, y: 166 },
  { id: 'lips', label: 'Центр губ', x: 515, y: 190 },
  { id: 'chin', label: 'Подбородок', x: 515, y: 220 },
  { id: 'ear-left', label: 'Ухо слева', x: 458, y: 158, estimated: true },
  { id: 'ear-right', label: 'Ухо справа', x: 570, y: 158, estimated: true },
  { id: 'neck-base', label: 'Основание шеи', x: 518, y: 282 },
  { id: 'shoulder-left', label: 'Плечо слева', x: 390, y: 294, estimated: true },
  { id: 'shoulder-right', label: 'Плечо справа', x: 633, y: 300 },
  { id: 'hand-left', label: 'Кисть слева', x: 313, y: 789 },
  { id: 'hand-right', label: 'Кисть справа', x: 711, y: 797 },
  { id: 'knee-left', label: 'Колено слева', x: 420, y: 989 },
  { id: 'knee-right', label: 'Колено справа', x: 647, y: 997 },
  { id: 'foot-left', label: 'Стопа слева', x: 412, y: 1456, estimated: true },
  { id: 'foot-right', label: 'Стопа справа', x: 770, y: 1451, estimated: true },
]

export const portraitLandmarks: readonly Landmark[] = [
  { id: 'eye-left', label: 'Глаз слева', x: 520, y: 491 },
  { id: 'eye-right', label: 'Глаз справа', x: 738, y: 490 },
  { id: 'brow-left', label: 'Бровь слева', x: 513, y: 422 },
  { id: 'brow-right', label: 'Бровь справа', x: 743, y: 422 },
  { id: 'nose', label: 'Кончик носа', x: 629, y: 617 },
  { id: 'lips', label: 'Центр губ', x: 629, y: 706 },
  { id: 'chin', label: 'Подбородок', x: 628, y: 829 },
  { id: 'ear-left', label: 'Ухо слева', x: 380, y: 522 },
  { id: 'ear-right', label: 'Ухо справа', x: 875, y: 522 },
  { id: 'neck-base', label: 'Основание шеи', x: 628, y: 1081 },
  { id: 'shoulder-left', label: 'Плечо слева', x: 151, y: 1105, estimated: true },
  { id: 'shoulder-right', label: 'Плечо справа', x: 1100, y: 1105, estimated: true },
]
