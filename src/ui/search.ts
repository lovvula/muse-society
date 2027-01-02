export function normalizeSearch(value: string) { return value.trim().toLocaleLowerCase('ru').replaceAll('ё', 'е') }
