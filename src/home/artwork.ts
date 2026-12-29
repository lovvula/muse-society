const files = import.meta.glob<string>('../../assets/furniture/**/*.{svg,png,webp}', {
  eager: true, import: 'default', query: '?url',
})

export function furnitureArtwork(file: string) {
  return files[`../../assets/furniture/${file}`]
}
