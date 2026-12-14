// The same finish selector edits a single preview component or an entire theme region.
import { TINT_MATERIALS, type ComponentTint, type NormalizedTint, type TintMaterial } from '../src/index'
import { ToggleGroup, ToggleGroupItem } from '../src/primitives'

export const MATERIAL_LABELS = { glass: 'Clear', blur: 'Blur', frosted: 'Frosted' } as const

export function SurfaceMaterial({ tint, onChange, animated, fill = false }: {
  tint: NormalizedTint
  onChange: (value: ComponentTint) => void
  animated: boolean
  fill?: boolean
}) {
  const { role, grade, saturation, material } = tint
  return (
    <ToggleGroup<'solid' | TintMaterial>
      aria-label="Surface material"
      fill={fill}
      value={material ?? 'solid'}
      onValueChange={(next) => onChange({ role, grade, saturation, material: next === 'solid' ? undefined : next })}
      animated={animated}
    >
      <ToggleGroupItem value="solid">Solid</ToggleGroupItem>
      {TINT_MATERIALS.map((value) => <ToggleGroupItem key={value} value={value}>{MATERIAL_LABELS[value]}</ToggleGroupItem>)}
    </ToggleGroup>
  )
}
