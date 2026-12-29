export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function readSave(storage: Pick<Storage, 'getItem'>, key: string, field: string): unknown {
  try {
    const entry: unknown = JSON.parse(storage.getItem(key) ?? 'null')
    return isRecord(entry) && entry.version === 1 ? entry[field] : undefined
  } catch {
    return undefined
  }
}

export function writeSave(storage: Pick<Storage, 'setItem'>, key: string, field: string, value: unknown) {
  storage.setItem(key, JSON.stringify({ version: 1, [field]: value }))
}
