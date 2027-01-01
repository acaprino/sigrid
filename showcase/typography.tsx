// The Font System in use across the 7-step UI type scale, titles, numeric figures, controls, icon stroke pairing, prose, and code.
import * as React from 'react'
import { useState } from 'react'
import { FormField, ItemList, ItemRow, Metric, Prose } from '../src/components'
import { BUNDLED_FONT_IDS, DEFAULT_FONT, SYSTEM_FONT, THEME_TYPE_SCALES, applyFont, applyNumericFont, fontById, type FontId, type ThemeTypeScale } from '../src/index'
import { NavItem, NavList } from '../src/layout'
import { Cluster, Column, Grid, Heading, Icon, Input, ProgressRing, Section, Select, Separator, Text, ToggleGroup, ToggleGroupItem, type SelectOption } from '../src/primitives'
import { Section as ShowcaseSection } from './parts'
import { cn } from '../src/lib/utils'

const QUICK_FONTS: readonly FontId[] = ['system', 'plex', 'instrument', 'lexend', 'nunito']

const FONT_ROLES: Readonly<Record<(typeof BUNDLED_FONT_IDS)[number] | typeof SYSTEM_FONT.id, string>> = {
  system: 'Default UI · native OS hinted (Segoe UI / SF Pro)',
  instrument: 'Editorial · Velina titles & prose',
  plex: 'Hinted technical · trading & ops',
  inter: 'Neutral geometric sans',
  lexend: 'ADHD · low crowding',
  atkinson: 'High glyph clarity',
  nunito: 'Kinetic text and titles',
  figtree: 'Kinetic figures',
  archivo: 'Extended athletic display',
  source: 'Brera menus & tables',
  serif: 'Editorial headings & prose',
  exo: 'Futuristic HUD UI',
  chakra: 'Chamfered HUD titles',
  mono: 'Code & telemetry mono',
  geist: 'Maps and workspaces',
  'geist-mono': 'Coordinates and time',
  'plex-mono': 'Hinted prices and positions',
  jakarta: 'Geometric display figures',
}

type FontSelectOption = SelectOption & { fontId: (typeof BUNDLED_FONT_IDS)[number] | typeof SYSTEM_FONT.id }

const BUNDLED_OPTIONS: FontSelectOption[] = [SYSTEM_FONT.id, ...BUNDLED_FONT_IDS].map((id) => ({
  value: id,
  fontId: id,
  label: fontById(id).label,
  description: FONT_ROLES[id],
}))

type NumericSelectOption = SelectOption & { fontId: FontId | null; stretch?: string }

const NUMERIC_OPTIONS: NumericSelectOption[] = [
  { value: 'inherit', fontId: null, label: 'Inherit interface font', description: 'Follows --font-sans' },
  { value: 'archivo', fontId: 'archivo', stretch: '108%', label: 'Archivo (108%)', description: 'Athletic extended figures' },
  { value: 'serif', fontId: 'serif', label: 'Source Serif 4', description: 'Brera report figures' },
  { value: 'jakarta', fontId: 'jakarta', label: 'Plus Jakarta Sans', description: FONT_ROLES.jakarta },
  { value: 'geist-mono', fontId: 'geist-mono', label: 'Geist Mono', description: 'Meridian coordinates' },
  { value: 'plex-mono', fontId: 'plex-mono', label: 'IBM Plex Mono', description: 'Margin quotes and Velina invoices' },
  { value: 'mono', fontId: 'mono', label: 'JetBrains Mono', description: 'Monospace telemetry' },
  { value: 'chakra', fontId: 'chakra', label: 'Chakra Petch', description: 'Angular HUD digits' },
  { value: 'plex', fontId: 'plex', label: 'IBM Plex Sans', description: 'Crisp financial tabular' },
  { value: 'figtree', fontId: 'figtree', label: 'Figtree', description: FONT_ROLES.figtree },
]

// The typographic roles, each drawn by its own utility (`type-*`): the type scale chosen above retunes them all, and
// each row reads back its size, interlinea, weight and tracking as the browser computed them.
const SCALE_ROWS = [
  { role: 'Display title', slot: 'display-sample', cls: 'type-display font-heading text-ink', sample: 'Field notes' },
  { role: 'Display figure', slot: 'display-sample', cls: 'type-display font-numeric text-ink', sample: '1.701' },
  { role: 'Page title', cls: 'type-title text-ink', sample: 'Quarterly design review' },
  { role: 'Section title', cls: 'type-heading text-ink', sample: 'Color and token roles' },
  { role: 'Subheading', cls: 'type-subheading text-ink', sample: 'Workspace preferences' },
  { role: 'Small title', cls: 'type-headline text-ink', sample: 'Release notes' },
  { role: 'Card title', cls: 'type-card text-ink', sample: 'Today in the studio' },
  { role: 'Panel title', cls: 'type-panel text-ink', sample: 'Workspace settings' },
  { role: 'Table heading', cls: 'type-table-head text-ink', sample: 'Due date' },
  { role: 'Figure', cls: 'type-figure font-numeric text-ink', sample: '98,4 %' },
  { role: 'Body text', cls: 'text-sm text-ink', sample: 'The team shared a draft for review.' },
  { role: 'Button', cls: 'type-button text-ink', sample: 'Export report' },
  { role: 'Caption & meta', cls: 'text-xs text-ink-soft', sample: 'Updated today · 4 files synced' },
  { role: 'Overline label', cls: 'type-label text-ink-mute', sample: 'Agents at work today' },
] as const

/** What the browser computed for a sample: `24/28 · 400 · -0.53px`. */
function measured(el: Element): string {
  const style = getComputedStyle(el)
  const px = (value: string) => Math.round(parseFloat(value) * 10) / 10
  const tracking = style.letterSpacing === 'normal' ? '0' : `${px(style.letterSpacing)}px`
  return `${px(style.fontSize)}/${px(style.lineHeight) || '—'} · ${style.fontWeight} · ${tracking}`
}

/**
 * A sample drawn in one face, set as an app sets it: `applyNumericFont` on the element (it writes the face and its
 * stretch as tokens, and holds the face even where it is the default one), read by the `font-numeric` utility. Never
 * a `fontFamily` written in a style.
 */
export function FaceSample({ font, stretch, className, ...props }: React.ComponentProps<'span'> & { font: FontId; stretch?: string | undefined }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  React.useLayoutEffect(() => {
    if (ref.current) applyNumericFont(ref.current, font, stretch ? { stretch } : undefined)
  }, [font, stretch])
  return <span ref={ref} className={cn('font-numeric', className)} {...props} />
}

export function QuickFontOptions() {
  return QUICK_FONTS.map((id) => (
    <ToggleGroupItem key={id} value={id}>
      <FaceSample font={id}>{fontById(id).label}</FaceSample>
    </ToggleGroupItem>
  ))
}

export function Typography() {
  const [place, setPlace] = useState<'overview' | 'settings'>('overview')
  const [font, setFont] = useState<FontId>(DEFAULT_FONT)
  const [numericFont, setNumericFont] = useState<'inherit' | FontId>('archivo')
  // '' keeps the stroke the icon set was drawn with.
  const [stroke, setStroke] = useState('')
  const [typeScale, setTypeScale] = useState<ThemeTypeScale>('default')
  const scale = typeScale === 'default' ? undefined : typeScale
  const [measures, setMeasures] = useState<readonly string[]>([])
  const quickValue = QUICK_FONTS.includes(font) ? font : ''
  const previewRef = React.useRef<HTMLDivElement>(null)
  const scaleRef = React.useRef<HTMLDivElement>(null)
  React.useLayoutEffect(() => {
    for (const node of [previewRef.current, scaleRef.current]) {
      if (!node) continue
      applyFont(node, font, stroke ? { iconStroke: Number(stroke) } : {})
      applyNumericFont(node, numericFont === 'inherit' ? null : numericFont, numericFont === 'archivo' ? { stretch: '108%' } : undefined)
    }
  }, [font, numericFont, stroke])
  React.useLayoutEffect(() => {
    const node = scaleRef.current
    if (!node) return
    // Read the rows together after layout, including changes to the user's text size.
    // Reattach for a new scale or face even when only weight or tracking changed.
    const samples = [...node.querySelectorAll('[data-type-sample]')]
    const resize = new ResizeObserver(() => {
      const next = samples.map(measured)
      setMeasures(previous => next.every((value, i) => value === previous[i]) ? previous : next)
    })
    for (const sample of samples) resize.observe(sample)
    return () => resize.disconnect()
  }, [typeScale, font, numericFont])
  return (
    <ShowcaseSection id="typography" title="Typography" icon="font" unframed note={`Compare ${BUNDLED_FONT_IDS.length} fonts and ${THEME_TYPE_SCALES.length} type scales for headings, text and numbers.`}>
      {/* Keep the controls aligned with the two preview columns. */}
      <Column gap="xl">
        <Section title="Interface & numeric pairing" icon={<Icon name="layout" />} gap="md">
          <Grid min="md" maxColumns={2} gap="xl">
            <Column gap="xs" align="start">
              <Text variant="strong">Interface font</Text>
              <div className="w-full">
                <Select<FontSelectOption>
                  aria-label="All bundled fonts"
                  value={font}
                  onValueChange={(v) => setFont(v as FontId)}
                  options={BUNDLED_OPTIONS}
                  renderMark={(o) => (
                    <FaceSample
                      font={o.fontId}
                      aria-hidden="true"
                      className="inline-flex h-5 w-6 shrink-0 items-center justify-center rounded-sm bg-ink/6 text-xs font-semibold text-ink"
                    >
                      Aa
                    </FaceSample>
                  )}
                  renderPreview={(o) => (
                    <FaceSample
                      font={o.fontId}
                      stretch={o.fontId === 'archivo' ? '108%' : undefined}
                      className="flex flex-col items-center gap-0.5 text-center"
                    >
                      <span className="text-xl leading-6 font-semibold text-ink">Aa Bb</span>
                      <span className="text-2xs leading-4 text-ink-mute tabular-nums">Il1 · O0 · 123</span>
                    </FaceSample>
                  )}
                />
              </div>
              <ToggleGroup aria-label="Preview font" value={quickValue} onValueChange={(v) => v && setFont(v as FontId)} data-typography-font-choice="">
                <QuickFontOptions />
              </ToggleGroup>
            </Column>
            <Column gap="xs" align="start">
              <Text variant="strong">Numeric font</Text>
              <div className="w-full">
                <Select<NumericSelectOption>
                  aria-label="Numeric figures font"
                  value={numericFont}
                  onValueChange={(v) => setNumericFont((v || 'inherit') as 'inherit' | FontId)}
                  options={NUMERIC_OPTIONS}
                  renderMark={(o) => (
                    <FaceSample
                      font={o.fontId ?? font}
                      stretch={o.stretch}
                      aria-hidden="true"
                      className="inline-flex h-5 w-8 shrink-0 items-center justify-center rounded-sm bg-ink/6 text-2xs font-semibold text-ink tabular-nums"
                    >
                      123
                    </FaceSample>
                  )}
                  renderPreview={(o) => (
                    <FaceSample
                      font={o.fontId ?? font}
                      stretch={o.stretch}
                      className="flex flex-col items-center gap-0.5 text-center tabular-nums"
                    >
                      <span className="text-xl leading-6 font-semibold text-ink">1,701</span>
                      <span className="text-2xs leading-4 text-ink-mute">4&apos;58&quot; · €42.90</span>
                    </FaceSample>
                  )}
                />
              </div>
            </Column>
            <Column gap="xs" align="start">
              <Text variant="strong">Type scale</Text>
              <ToggleGroup aria-label="Type scale" value={typeScale} onValueChange={(v) => v && setTypeScale(v as ThemeTypeScale)}>
                {THEME_TYPE_SCALES.map((id) => (
                  <ToggleGroupItem key={id} value={id}>{id[0]!.toUpperCase() + id.slice(1)}</ToggleGroupItem>
                ))}
              </ToggleGroup>
            </Column>
            <Column gap="xs" align="start">
              <Text variant="strong">Icon stroke</Text>
              <ToggleGroup aria-label="Icon stroke" value={stroke} onValueChange={setStroke}>
                <ToggleGroupItem value="">As drawn</ToggleGroupItem>
                <ToggleGroupItem value="1.5">1.5 px</ToggleGroupItem>
                <ToggleGroupItem value="1.75">1.75 px</ToggleGroupItem>
                <ToggleGroupItem value="2">2 px</ToggleGroupItem>
              </ToggleGroup>
            </Column>
          </Grid>
        </Section>
        <Grid min="md" gap="xl">
        <div ref={scaleRef} data-type-scale={scale} className="min-w-0">
          <Column gap="md" width="prose">
            <Prose>
              <h2>Reading</h2>
              <p>Keep the project’s shared plans and decisions in <em>Release notes</em>. Use <code>notes.md</code> for the detailed record.</p>
            </Prose>
            <Text variant="note" mono>git diff notes.md</Text>
            <Separator decorative />
            <Column gap="xs">
              <Heading level={3} size="small">Shortened values</Heading>
              <Text variant="note">Tap the path or press Tab to read the full filename.</Text>
              <Text mono truncate>workspace/reports/quarterly-expenses/approved/international-travel/reimbursement-summary.pdf</Text>
            </Column>
            <Separator decorative />
            <Column gap="xs">
              <Heading level={3} size="small">Typographic roles</Heading>
              <Text variant="note">Size and line height (px) · Weight · Letter spacing</Text>
              <div className="@container divide-y divide-line">
                {SCALE_ROWS.map((row, index) => (
                  <div key={row.role} className="grid min-w-0 items-baseline gap-1 py-2 @sm:grid-cols-[10rem_minmax(0,1fr)] @sm:gap-3">
                    <span className="flex flex-col font-mono text-2xs text-ink-mute tabular-nums">
                      <span>{row.role}</span>
                      <span data-type-measure="" className="min-h-lh">{measures[index]}</span>
                    </span>
                    <span data-type-sample="" data-slot={'slot' in row ? row.slot : undefined} className={`min-w-0 wrap-anywhere ${row.cls}`}>{row.sample}</span>
                  </div>
                ))}
              </div>
            </Column>
          </Column>
        </div>
        <div ref={previewRef} data-type-scale={scale} className="flex min-w-0 flex-col gap-6">
          <Column gap="sm">
            <NavList aria-label="Icon and label pairing">
              <NavItem current={place === 'overview'} icon={<Icon name="layout" />} onClick={() => setPlace('overview')}>
                Overview
              </NavItem>
              <NavItem current={place === 'settings'} icon={<Icon name="settings" />} onClick={() => setPlace('settings')}>
                Settings
              </NavItem>
            </NavList>
            <Cluster gap="md" align="center" wrap>
              <ProgressRing size="md" aria-label="Daily target" value={1701} max={2200} showValue />
              <Metric label="Calories left" value="1,701 kcal" delta={{ value: '+14 g protein', direction: 'up' }} variant="plain" />
            </Cluster>
            <Text variant="caption">
              Glyph check ({fontById(font).label}): Il1 · O0 · rn m · bd pq · <Text variant="strong" numeric>€ 1.240,50</Text>
            </Text>
          </Column>
          <Text variant="muted">
            Labels use {fontById(font).label}. Figures use {numericFont === 'inherit' ? 'the same font' : fontById(numericFont).label}.
            {' '}The navigation icons have {stroke ? `a ${stroke} px stroke` : 'the stroke their set was drawn with'}.
          </Text>
          <ItemList aria-label="Project files">
            <ItemRow title="Release notes" description="Updated today" leading={<Icon name="file" />} />
          </ItemList>
          <FormField label="Project name">
            <Input defaultValue="Field notes" />
          </FormField>
        </div>
        </Grid>
      </Column>
    </ShowcaseSection>
  )
}
