// Validated per-role type and surface choices shared by the canvas and the generated app.
import { useState } from 'react'
import { ACTION_DISPLAY_MODES, DEFAULT_ACTION_DISPLAY, DEFAULT_ROW_ACTIONS, DEFAULT_SUMMARY_WHEN, CANONICAL_TINT_SHADES, COLOR_HARMONIES, PALETTE_ROLES, THEME_TINT_REGIONS, TINT_MATERIALS,
  type FontId, type ThemeTintRegion, FONTS, SYSTEM_FONT, THEME_TYPE_SCALES, THEME_ELEVATIONS, THEME_CHROMES, THEME_ROOMS, THEME_CHARTS, THEME_NAV_MARKS, THEME_NAV_COUNTS, THEME_ROW_ACTIONS, THEME_SUMMARY_MODES,
  isFontId, type DisplayType, type HeadingWeight, type ThemeLook, type ThemePreset } from '../../src/index'
import { Column, Select, Switch, Text } from '../../src/primitives'

const choices = {
  material: ['solid', 'glass', 'clear'], typeScale: THEME_TYPE_SCALES, elevation: THEME_ELEVATIONS,
  chrome: THEME_CHROMES, room: THEME_ROOMS, charts: THEME_CHARTS, navMark: THEME_NAV_MARKS, navCounts: THEME_NAV_COUNTS, rowActions: THEME_ROW_ACTIONS, summaryWhen: THEME_SUMMARY_MODES, actionDisplay: ACTION_DISPLAY_MODES, attention: ['sheen', 'laser'],
} as const
const tints = [...CANONICAL_TINT_SHADES, ...PALETTE_ROLES, ...TINT_MATERIALS]
const labels = { material: 'Surface', typeScale: 'Type scale', elevation: 'Elevation', chrome: 'Controls', room: 'Room', charts: 'Charts', navMark: 'Nav mark', navCounts: 'Nav counts', rowActions: 'Row actions', summaryWhen: 'Show summaries', actionDisplay: 'Action buttons', attention: 'Attention' }
const keys = Object.keys(choices) as (keyof typeof choices)[]
type Surface = Pick<ThemeLook, keyof typeof choices>
export type Dials = {
  monoFont?: FontId
  harmony?: typeof COLOR_HARMONIES[number]
  tints?: Partial<Record<ThemeTintRegion, typeof tints[number]>>
  heading?: NonNullable<ThemePreset['heading']>
  numeric?: NonNullable<ThemePreset['numeric']>
  display?: DisplayType
  look?: Surface
}

const sizes = ['compact', 'poster', 'hero'] as const
const tracks = ['tight', 'normal', 'open'] as const
const weights = ['400', '500', '600', '700', '800'] as const
const widths = ['75%', '85%', '95%', '100%', '105%', '108%', '115%', '125%']
function object(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
const weight = (value: unknown) => (typeof value === 'string' || typeof value === 'number') && weights.some(w => w === String(value)) ? Number(value) as HeadingWeight : undefined
const width = (value: unknown) => typeof value === 'string' && /^\d{2,3}(?:\.\d+)?%$/.test(value) && parseFloat(value) >= 50 && parseFloat(value) <= 200 ? value : undefined

export function readDials(data: unknown): Dials | undefined {
  const d = object(data)
  const heading = object(d.heading)
  const numeric = object(d.numeric)
  const display = object(d.display)
  const surface = object(d.look)
  const result: Dials = {}
  if (isFontId(d.monoFont)) result.monoFont = d.monoFont
  const harmony = COLOR_HARMONIES.find(v => v === d.harmony)
  if (harmony) result.harmony = harmony
  const regions = object(d.tints)
  for (const region of THEME_TINT_REGIONS) {
    const tint = tints.find(v => v === regions[region])
    if (tint) (result.tints ??= {})[region] = tint
  }
  if (isFontId(heading.font)) result.heading = { font: heading.font, weight: weight(heading.weight) ?? 600, stretch: width(heading.stretch) }
  if (isFontId(numeric.font)) result.numeric = { font: numeric.font, displayOnly: numeric.displayOnly === true, stretch: width(numeric.stretch) }
  const size = sizes.find(s => s === display.size)
  const tracking = tracks.find(s => s === display.tracking)
  if (size || tracking || weight(display.weight)) result.display = { size, tracking, weight: weight(display.weight) }
  const pairs = keys.filter(k => choices[k].some(v => v === surface[k])).map(k => [k, surface[k]])
  if (pairs.length) result.look = Object.fromEntries(pairs)
  return Object.keys(result).length ? result : undefined
}

function Dial({ label, options, value, onChange }: { label: string; options: readonly string[]; value?: string | number; onChange: (value: string) => void }) {
  const values = value && !options.includes(String(value)) ? [...options, String(value)] : options
  return <Column gap="xs">
    <Text variant="caption">{label}</Text>
    <Select aria-label={label} options={[{ value: 'inherit', label: 'Theme default' }, ...values.map(v => ({ value: v, label: v }))]}
      value={value === undefined ? 'inherit' : String(value)} onValueChange={v => onChange(v === 'inherit' ? '' : v)} />
  </Column>
}

const behaviourKeys = ['rowActions', 'summaryWhen', 'actionDisplay'] as const
const behaviourLabels = { visible: 'Always visible', contextual: 'On hover or focus', always: 'Always', closed: 'Only when closed', icons: 'Icons', both: 'Icons & labels', labels: 'Labels only' }

// These are user choices. Carry only the explicit values when a different preset replaces the visual dials.
export function behaviourOf(dials?: Dials): Dials | undefined {
  return readDials({ look: { rowActions: dials?.look?.rowActions, summaryWhen: dials?.look?.summaryWhen, actionDisplay: dials?.look?.actionDisplay } })
}

export function BehaviourFields({ value, preset, onChange }: { value?: Dials; preset?: ThemeLook | undefined; onChange: (value?: Dials) => void }) {
  const defaults = { rowActions: preset?.rowActions ?? DEFAULT_ROW_ACTIONS, summaryWhen: preset?.summaryWhen ?? DEFAULT_SUMMARY_WHEN, actionDisplay: preset?.actionDisplay ?? DEFAULT_ACTION_DISPLAY }
  return <Column gap="sm">
    {behaviourKeys.map(key => <Column key={key} gap="xs">
      <Text variant="caption">{labels[key]}</Text>
      <Select aria-label={labels[key]}
        options={[{ value: 'inherit', label: 'Theme default · ' + behaviourLabels[defaults[key]] },
          ...choices[key].map(v => ({ value: v, label: behaviourLabels[v] }))]}
        value={value?.look?.[key] ?? 'inherit'}
        onValueChange={v => onChange(readDials({ ...value, look: { ...value?.look, [key]: v } }))} />
    </Column>)}
  </Column>
}

export function DialFields({ value = {}, onChange }: { value?: Dials; onChange: (value?: Dials) => void }) {
  const { heading, numeric, display, look } = value
  const [region, setRegion] = useState<ThemeTintRegion>('sidebar')
  const fonts = [{ value: 'inherit', label: 'Theme default' }, ...[SYSTEM_FONT, ...FONTS].map(f => ({ value: f.id, label: f.label }))]
  const set = (key: keyof Dials, patch: unknown) => onChange(readDials({ ...value, [key]: patch }))
  return <Column gap="md">
    <details><summary className="mb-2 cursor-pointer text-sm">Headings, figures and code</summary>
    <Column gap="sm">
    {(['heading', 'numeric'] as const).map(role => {
      const current = value[role]
      const label = role === 'heading' ? 'Heading' : 'Numeric'
      return <Column gap="sm" key={role}>
        <Text variant="caption">{label} font</Text>
        <Select aria-label={label + ' font'} options={fonts}
          value={current?.font ?? 'inherit'} onValueChange={font => set(role, { ...current, font })} />
        {current && <Dial label={label + ' width'} options={widths} value={current.stretch} onChange={stretch => set(role, { ...current, stretch })} />}
        {role === 'heading' && heading && <Dial label="Heading weight" options={weights} value={heading.weight} onChange={n => set('heading', { ...heading, weight: n })} />}
        {role === 'numeric' && numeric && <Switch checked={!!numeric.displayOnly}
          onCheckedChange={displayOnly => set('numeric', { ...numeric, displayOnly })}>Large figures only</Switch>}
      </Column>
    })}
    <Text variant="caption">Code font</Text>
    <Select aria-label="Code font" options={fonts} value={value.monoFont ?? 'inherit'} onValueChange={font => set('monoFont', font)} />
    </Column></details>
    <details><summary className="mb-2 cursor-pointer text-sm">Cover typography</summary>
    <Column gap="sm">
    <Dial label="Cover size" options={sizes} value={display?.size} onChange={size => set('display', { ...display, size })} />
    <Dial label="Cover weight" options={weights} value={display?.weight} onChange={n => set('display', { ...display, weight: n })} />
    <Dial label="Cover tracking" options={tracks} value={display?.tracking} onChange={tracking => set('display', { ...display, tracking })} />
    </Column></details>
    <details><summary className="mb-2 cursor-pointer text-sm">Colour and regional finishes</summary>
    <Column gap="sm">
      <Dial label="Colour harmony" options={COLOR_HARMONIES} value={value.harmony} onChange={v => set('harmony', v)} />
      <Text variant="caption">Region</Text>
      <Select aria-label="Region" options={THEME_TINT_REGIONS.map(v => ({ value: v, label: v.replace(/Bar$/, ' bar') }))}
        value={region} onValueChange={v => setRegion(v as ThemeTintRegion)} />
      <Dial label="Tint or finish" options={tints} value={value.tints?.[region]} onChange={v => set('tints', { ...value.tints, [region]: v })} />
    </Column></details>
    <details><summary className="mb-2 cursor-pointer text-sm">Surface and layout</summary>
    <Column gap="sm">
    {keys.filter(k => !behaviourKeys.some(key => key === k)).map(k => <Dial key={k} label={labels[k]} options={choices[k]} value={look?.[k]} onChange={v => set('look', { ...look, [k]: v })} />)}
    </Column></details>
  </Column>
}
