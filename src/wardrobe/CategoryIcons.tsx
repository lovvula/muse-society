import type { SVGProps } from 'react'
import type { Category } from './catalog.ts'

export type WardrobeIconProps = SVGProps<SVGSVGElement>

/** Shared 24-unit outline grid. Keep geometry and stroke independent of UI libraries. */
function WardrobeIcon({ children, className = '', ...props }: WardrobeIconProps) {
  return <svg {...props} className={'wardrobe-category-icon ' + className} xmlns="http://www.w3.org/2000/svg"
    width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
    strokeLinecap="round" strokeLinejoin="round" focusable="false">{children}</svg>
}

export function TShirtIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M8 3.5 3 6.5 5.5 11 8 9.5v11h8v-11l2.5 1.5L21 6.5l-5-3c-1 3.5-7 3.5-8 0Z" /></WardrobeIcon>
}
export function TrousersIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M5 3h14l1 18h-6l-2-10-2 10H4L5 3Z" /><path d="M5 6h14M12 6v5" /></WardrobeIcon>
}
export function SkirtIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M8 3h8l1 3 4 15H3L7 6l1-3ZM7 6h10M9.5 9 8 18m6.5-9 1.5 9" /></WardrobeIcon>
}
export function DressIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M8 3h2q2 5 4 0h2l-1 7 6 11H3l6-11-1-7ZM9 10h6" /></WardrobeIcon>
}
export function JacketIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M8 3h8l4 2 2 12-4 1-1-7v10H7V11l-1 7-4-1L4 5l4-2Z" /><path d="M9 3 8 8l4 4 4-4-1-5M12 12v9" /></WardrobeIcon>
}
export function PumpIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M4.6 5c1.9 1.2 4 4.5 7 8.4 1.8 2.3 3.2 2.6 5.4 2l3.1 1.3c1.3.6 1.9 1.2 1.9 1.8q0 .5-1.2.5h-8c-1.5 0-2-.3-2.8-1.3-1.5-2.1-2.7-4.7-4.3-5.2-.6.6-.5 4-.5 6.5H3.7c0-3 .1-5.9-.9-7.6C1.4 9.5 2.7 7 4.6 5Z" /></WardrobeIcon>
}
export function HandbagIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M5 8h14l2 13H3L5 8ZM8 8V6a4 4 0 0 1 8 0v2" /></WardrobeIcon>
}
export function SunglassesIcon(props: WardrobeIconProps) {
  return <WardrobeIcon {...props}><path d="M2 9h8v3a4 4 0 0 1-8 0V9Zm12 0h8v3a4 4 0 0 1-8 0V9ZM10 10q2-2 4 0M2 9 1 7m21 2 1-2" /></WardrobeIcon>
}

export const wardrobeCategoryIcons = {
  top: TShirtIcon, bottom: TrousersIcon, skirt: SkirtIcon, dress: DressIcon,
  outerwear: JacketIcon, shoes: PumpIcon, bag: HandbagIcon, accessories: SunglassesIcon,
} satisfies Record<Category, (props: WardrobeIconProps) => React.JSX.Element>
