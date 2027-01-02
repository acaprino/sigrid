// Translate only known visual fields. Input is text, never a stylesheet, a path to load, or executable markup.
import * as React from 'react'
import { type ThemePresetId, type ThemePresetOverride } from '../src/index'
import { Button, Column, Input, Select, Text, Textarea } from '../src/primitives'
import { FormField } from '../src/components'
import { styles } from './style-index'

export const families = ['visual-grid', 'atmosphere-media', 'editorial-list', 'hero-metric', 'tactile-tool', 'playful-guide', 'timeline-tracker', 'data-console'] as const
export const materials = [...new Set(styles.map(row => row[4]))].sort()
export const faces = [...new Set(styles.map(row => row[5]))].sort()
export const optionsOf = (values: readonly string[], all: string) => [
  { label: all, value: 'all' }, ...values.map(value => ({ value, label: value.replace(/-/g, ' ') })),
]

const themeTags: Record<ThemePresetId, [string, string]> = {
  margin: ['flat', 'mono'], kinetic: ['illustrated', 'rounded'], neotokyo: ['neon', 'display'],
  ashfall: ['flat', 'sans'], dreamdiver: ['tactile', 'sans'], meridian: ['flat', 'sans'],
  brera: ['paper', 'serif'], andante: ['paper', 'sans'], velina: ['paper', 'sans'], lume: ['tactile', 'sans'],
  'office-pro': ['flat', 'sans'],
}
export function defaultTags(theme: ThemePresetId): [string, string] {
  return themeTags[theme]
}

export type Design = {
  name: string
  theme: ThemePresetId
  color?: string
  scheme?: 'light' | 'dark'
  material: string
  face: string
  families: string[]
  overrides: Pick<ThemePresetOverride, 'heading' | 'numeric' | 'display' | 'look'>
  both: boolean
}

export function mapDesign(input: string): Design | undefined {
  const source = input.toLowerCase().trim().replace(/[*_`"]/g, '')
  if (!source) return
  const field = (name: string) => source.match(new RegExp('(?:^|[|\\n ,])(?:' + name + ')[ \\t]*[:=|][ \\t]*([^|\\n]+)'))?.[1]?.trim()
  const title = field('name')?.replace(/\s+/g, '-')
  const row = styles.find(([slug]) => title === slug || source === slug || source.includes('/' + slug + '.md') || source.startsWith('# ' + slug.replace(/-/g, ' ') + '\n'))
  const hex = (name: string) => field(name)?.match(/#[a-f0-9]{6}\b/)?.[0]
  const color = hex('accent(?: color)?') ?? hex('primary(?: color)?|brand(?: color)?') ?? row?.[1]
  const mode = field('mode|scheme|color scheme|appearance')?.match(/^(dark|light)\b/)?.[1] ?? row?.[2]
  const familiesFound = families.filter(name => source.includes(name) || row?.[6].split(',').includes(name))
  const material = materials.find(name => field('material')?.split(',')[0] === name) ?? row?.[4]
  const font = field('typeface|font(?:[ -]?family)?') ?? field('typography')
  const face = faces.find(name => font === name) ?? (font?.includes('condensed') ? 'condensed' : font?.includes('mono') ? 'mono' : row?.[5])
  if (!row && !color && !familiesFound.length && !face && !material && mode !== 'dark' && mode !== 'light') return
  const theme = face === 'mono' ? 'margin' : face === 'serif' ? 'brera' : material?.startsWith('neon') ? 'neotokyo' :
    material === 'paper' ? 'andante' : face === 'rounded' || familiesFound.includes('playful-guide') ? 'kinetic' : 'ashfall'
  const condensed = face === 'condensed'
  const display = condensed || face === 'display'
  return {
    name: row?.[0] ?? 'Custom design', theme, color, scheme: mode === 'dark' || mode === 'light' ? mode : undefined,
    families: familiesFound, material: material ?? defaultTags(theme)[0], face: face ?? defaultTags(theme)[1], both: row?.[3] ?? false,
    overrides: {
      ...(display ? { heading: { font: 'archivo', weight: 700, stretch: condensed ? '75%' : '100%' },
        display: { size: 'poster', weight: 800, tracking: 'tight' } } as const : {}),
      ...(face === 'rounded' ? { heading: { font: 'nunito', weight: 700 } } as const : {}),
      ...(familiesFound.includes('hero-metric') ? { numeric: { font: 'archivo', stretch: condensed ? '80%' : '105%', displayOnly: true } } as const : {}),
      look: {
        ...(material === 'glass' ? { material: 'glass' } : {}),
        ...(material === 'flat' ? { elevation: 'flat' } : {}),
        ...(material === 'tactile' ? { chrome: 'tactile' } : {}),
        ...(display ? { typeScale: 'expressive' } : {}),
      },
    },
  }
}

export function DesignPicker({ value, onChange, onApply }: {
  value: string
  onChange: (text: string) => void
  onApply?: (design: Design) => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const [filter, setFilter] = React.useState('')
  const [family, setFamily] = React.useState('all')
  const [material, setMaterial] = React.useState('all')
  const [face, setFace] = React.useState('all')
  const matches = styles.filter(row =>
    (family === 'all' || row[6].split(',').includes(family)) && (material === 'all' || material === row[4]) &&
    (face === 'all' || face === row[5]) && row[0].includes(filter.trim().toLowerCase().replace(/ /g, '-')))
  const design = React.useMemo(() => mapDesign(value), [value])
  return (
    <details className="min-w-0" onToggle={event => setExpanded(event.currentTarget.open)}>
      <summary className="min-h-11 cursor-pointer py-3 text-sm font-medium">Stringers styles · {styles.length} or DESIGN.md</summary>
      {expanded && <Column gap="sm" pad="sm">
        <FormField label="Find a style">
          <Input type="search" value={filter} onChange={e => setFilter(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.preventDefault() }} />
        </FormField>
        <FormField label="Style family"><Select value={family} onValueChange={setFamily} options={optionsOf(families, 'All families')} /></FormField>
        <FormField label="Style material"><Select value={material} onValueChange={setMaterial} options={optionsOf(materials, 'All materials')} /></FormField>
        <FormField label="Style typography"><Select value={face} onValueChange={setFace} options={optionsOf(faces, 'All typefaces')} /></FormField>
        <FormField label="Stringers style">
          <Select value={matches.some(row => row[0] === value) ? value : 'all'}
            onValueChange={next => onChange(next === 'all' ? '' : next)} options={optionsOf(matches.map(row => row[0]), matches.length + ' matching styles')} />
        </FormField>
        <FormField label="Design specification">
          <Textarea rows={2} maxRows={6} placeholder="Paste DESIGN.md or a style slug" value={value} onChange={e => onChange(e.target.value)} />
        </FormField>
        {design ? <>
          <Text variant="note">{[design.name, design.theme, design.scheme, design.color, design.face, design.material, ...design.families].filter(Boolean).join(' · ')}</Text>
          <Text variant="note">Sigrid approximates typography and surfaces. Layout and artwork stay yours. {design.both ? 'Both schemes use the same seed.' : 'The other scheme is generated.'}</Text>
          {onApply && <Button variant="outline" onAction={() => onApply(design)}>Apply style</Button>}
        </> : value ? <Text role="status">No supported fields. Use an accent, scheme, typeface, material or family.</Text> : null}
      </Column>}
    </details>
  )
}
