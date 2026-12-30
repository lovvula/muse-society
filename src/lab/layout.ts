import { canvas, layerOrder } from '../character/model.ts'
import type { Landmark, Layer } from '../character/model.ts'
import { portraitLandmarks } from '../character/registration.ts'

export function exportLayout(figureId: string, landmarks: readonly Landmark[], layers: readonly Layer[]) {
  return {
    version: 1,
    figureId,
    canvas: { ...canvas, origin: 'top-left', units: 'px', xDirection: 'right', yDirection: 'down' },
    landmarks,
    portraitReference: { width: 1254, height: 1254, landmarks: portraitLandmarks },
    layers: layers.map((layer) => ({
      id: layer.id, name: layer.label, slot: layer.slot, order: layerOrder(layer),
      x: layer.x, y: layer.y, width: layer.width, height: layer.height, scale: layer.scale,
      opacity: layer.opacity, visible: layer.visible,
      source: layer.art.kind === 'raster' ? { file: layer.art.file } : layer.art,
      ...(layer.tint && { tint: layer.tint }),
      ...(layer.clip && { clip: layer.clip }),
      ...(layer.mask && {
        mask: {
          file: layer.mask.file, x: layer.mask.x, y: layer.mask.y,
          width: layer.mask.width, height: layer.mask.height,
        },
      }),
    })),
  }
}
