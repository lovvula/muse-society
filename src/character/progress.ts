import { isRecord, readSave, writeSave } from '../persistence.ts'
import { choiceAvailable, getGroup, groupIds } from './catalog.ts'
import type { Appearance, GroupId } from './catalog.ts'

export const storageKey = 'muse-society.character'

export const defaultAppearance = Object.fromEntries(
  groupIds.map((id) => [id, getGroup(id).defaultId]),
) as Appearance

export function normalizeAppearance(value: unknown): Appearance {
  const appearance = { ...defaultAppearance }
  if (!isRecord(value)) return appearance
  for (const id of groupIds) {
    const option = getGroup(id).choices.find((choice) => choice.id === value[id])
    if (option && choiceAvailable(id, option, appearance.figure)) appearance[id] = option.id
  }
  return appearance
}

export function selectChoice(appearance: Appearance, id: GroupId, value: string): Appearance {
  const option = getGroup(id).choices.find((choice) => choice.id === value)
  if (!option || !choiceAvailable(id, option, appearance.figure) || appearance[id] === value) return appearance
  return normalizeAppearance({ ...appearance, [id]: value })
}

export function readProgress(storage: Pick<Storage, 'getItem'>, legacyAccessory?: string): Appearance {
  const data = readSave(storage, storageKey, 'appearance')
  const appearance = normalizeAppearance(data)
  if (legacyAccessory && (!isRecord(data) || data.accessories === undefined)) {
    return selectChoice(appearance, 'accessories', legacyAccessory)
  }
  return appearance
}

export function writeProgress(storage: Pick<Storage, 'setItem'>, appearance: Appearance) {
  writeSave(storage, storageKey, 'appearance', appearance)
}
