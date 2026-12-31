import { memo, useEffect, useState } from 'react'
import { CharacterRenderer } from '../character/CharacterRenderer.tsx'
import { cameras, orderLayers } from '../character/model.ts'
import type { Layer } from '../character/model.ts'

function artworkSources(layers: readonly Layer[]) {
  const sources = new Set<string>()
  for (const { art, mask } of orderLayers(layers)) {
    if (art.kind === 'raster') sources.add(art.src)
    if (mask) sources.add(mask.src)
  }
  return sources
}

export const SalonCharacter = memo(function SalonCharacter({
  layers, closeUp,
}: { layers: readonly Layer[]; closeUp: boolean }) {
  const [displayedLayers, setDisplayedLayers] = useState(layers)

  useEffect(() => {
    if (displayedLayers === layers) return

    const displayedSources = artworkSources(displayedLayers)
    const incomingSources = [...artworkSources(layers)].filter((src) => !displayedSources.has(src))
    if (!incomingSources.length) {
      setDisplayedLayers(layers)
      return
    }

    let active = true
    // Keep the current composition visible until the incoming images and masks are ready.
    const images = incomingSources.map((src) => {
      const image = new Image()
      image.src = src
      return image
    })
    void Promise.all(images.map((image) => image.decode())).then(() => {
      if (active) setDisplayedLayers(layers)
    }, () => {
      // If an asset fails to load, leave the last complete composition on screen.
    })

    return () => { active = false }
  }, [displayedLayers, layers])

  return (
    <CharacterRenderer
      className="stage-character"
      layers={displayedLayers}
      frame={closeUp ? cameras.close : cameras.full}
      fullBodyScale={!closeUp}
      label={closeUp ? 'Персонаж крупным планом' : 'Персонаж в полный рост'}
    />
  )
})
