import { useId } from 'react'
import type { ReactNode } from 'react'
import { canvas, CHARACTER_BASE_SCALE, characterGround, orderLayers } from './model.ts'
import type { Frame, Layer } from './model.ts'

type Props = {
  layers: readonly Layer[]
  frame?: Frame
  className?: string
  label?: string
  fullBodyScale?: boolean
  underlay?: ReactNode
  children?: ReactNode
}

function tintMatrix(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255)
  return `${red} 0 0 0 0  0 ${green} 0 0 0  0 0 ${blue} 0 0  0 0 0 1 0`
}

function RenderLayer({ layer }: { layer: Layer }) {
  const id = useId()
  const { art, clip, mask, tint } = layer
  return (
    <g
      data-layer={layer.id}
      transform={`translate(${layer.x} ${layer.y}) scale(${layer.scale})`}
      opacity={layer.opacity}
    >
      {(clip || mask || tint) && (
        <defs>
          {clip && <clipPath id={`${id}-clip`}><path d={clip} clipRule="evenodd" /></clipPath>}
          {mask && (
            <mask
              id={`${id}-mask`}
              maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" style={{ maskType: 'alpha' }}
              x={mask.x} y={mask.y} width={mask.width} height={mask.height}
            >
              <image href={mask.src} x={mask.x} y={mask.y} width={mask.width} height={mask.height} />
            </mask>
          )}
          {tint && (
            <filter id={`${id}-tint`} colorInterpolationFilters="sRGB">
              <feColorMatrix type="matrix" values={tintMatrix(tint)} />
            </filter>
          )}
        </defs>
      )}
      <g clipPath={clip ? `url(#${id}-clip)` : undefined}
        mask={mask ? `url(#${id}-mask)` : undefined} filter={tint ? `url(#${id}-tint)` : undefined}>
        {art.kind === 'raster'
          ? <image href={art.src} width={layer.width} height={layer.height} />
          : art.dots.map((dot, index) => (
            <circle key={index} cx={dot.x} cy={dot.y} r={dot.radius} fill={art.color} opacity={dot.opacity} />
          ))}
      </g>
    </g>
  )
}

export function CharacterRenderer({ layers, frame = canvas, className, label, fullBodyScale, underlay, children }: Props) {
  const { x, y } = characterGround
  const transform = fullBodyScale
    ? `translate(${x} ${y}) scale(${CHARACTER_BASE_SCALE}) translate(${-x} ${-y})` : undefined
  return (
    <svg
      className={className}
      viewBox={`${frame.x} ${frame.y} ${frame.width} ${frame.height}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {underlay}
      <g transform={transform}>
        {orderLayers(layers).map((layer) => <RenderLayer key={layer.id} layer={layer} />)}
      </g>
      {children}
    </svg>
  )
}
