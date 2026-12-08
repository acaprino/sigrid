// The Font System in use across the 7-step UI type scale, titles, controls, icon stroke pairing, prose, and code.
import { useState } from 'react'
import { FormField, ItemList, ItemRow, Prose } from '../src/components'
import { BUNDLED_FONT_IDS, DEFAULT_FONT, applyFont, fontById, type FontId } from '../src/index'
import { NavItem, NavList } from '../src/layout'
import { Column, Grid, Heading, Icon, Input, Section, Select, Separator, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Section as ShowcaseSection } from './parts'

const QUICK_FONTS: readonly FontId[] = ['instrument', 'plex', 'lexend', 'atkinson', 'nunito']
const BUNDLED_OPTIONS = BUNDLED_FONT_IDS.map((id) => ({ value: id, label: fontById(id).label }))

const SCALE_ROWS = [
  { label: '24 px · 600', role: 'Page title', prop: 'Heading size="page"', cls: 'text-2xl font-heading text-ink', sample: 'Quarterly design review' },
  { label: '20 px · 600', role: 'Section title', prop: 'Heading size="section"', cls: 'text-xl font-heading text-ink', sample: 'Color and token roles' },
  { label: '18 px · 600', role: 'Card title', prop: 'Heading size="card"', cls: 'text-lg font-heading text-ink', sample: 'Workspace preferences' },
  { label: '16 px · 600', role: 'Small title', prop: 'Heading size="small"', cls: 'text-base font-heading text-ink', sample: 'Release notes' },
  { label: '14 px · 400', role: 'Body & controls', prop: 'Text', cls: 'text-sm text-ink', sample: 'Readable interface copy steps up to 16 px on touch phones.' },
  { label: '13 px · 400', role: 'Caption & meta', prop: 'Text variant="caption"', cls: 'text-xs text-ink-soft', sample: 'Updated today · 4 files synced' },
  { label: '12 px · 500', role: 'Label & shortcut', prop: 'Text variant="note"', cls: 'text-2xs font-medium text-ink-mute', sample: 'SHORTCUT · CTRL K' },
] as const

export function Typography() {
  const [place, setPlace] = useState<'overview' | 'settings'>('overview')
  const [font, setFont] = useState<FontId>(DEFAULT_FONT)
  const [stroke, setStroke] = useState('1.5')
  const quickValue = QUICK_FONTS.includes(font) ? font : ''
  return (
    <ShowcaseSection id="typography" title="Typography" icon="font" note="Instrument Sans is the default for interface text, titles, and reading prose across a 7-step type scale (12–24 px) and 3 weights (400, 500, 600). Ten OFL families ship bundled in fonts.css for UI, ADHD reading, editorial prose and HUD ambients.">
      <Grid min="md" gap="xl">
        <Section title="Interface" icon={<Icon name="layout" />} gap="md">
          <Column gap="sm">
            <Column gap="xs" align="start">
              <Text variant="strong">Preview font</Text>
              <ToggleGroup aria-label="Preview font" value={quickValue} onValueChange={(v) => v && setFont(v as FontId)} data-typography-font-choice="">
                {QUICK_FONTS.map((id) => (
                  <ToggleGroupItem key={id} value={id}>{fontById(id).label}</ToggleGroupItem>
                ))}
              </ToggleGroup>
              <div className="w-64">
                <Select
                  aria-label="All bundled fonts"
                  value={font}
                  onValueChange={(v) => setFont(v as FontId)}
                  options={BUNDLED_OPTIONS}
                />
              </div>
            </Column>
            <Column gap="xs" align="start">
              <Text variant="strong">Icon stroke</Text>
              <ToggleGroup aria-label="Icon stroke" value={stroke} onValueChange={setStroke}>
                <ToggleGroupItem value="1.25">1.25 px</ToggleGroupItem>
                <ToggleGroupItem value="1.5">1.5 px</ToggleGroupItem>
                <ToggleGroupItem value="2">2 px</ToggleGroupItem>
              </ToggleGroup>
            </Column>
            <div ref={(node) => { if (node) applyFont(node, font, { iconStroke: Number(stroke) }) }}>
              <Column gap="sm">
                <NavList aria-label="Icon and label pairing">
                  <NavItem current={place === 'overview'} icon={<Icon name="layout" />} onClick={() => setPlace('overview')}>
                    Overview
                  </NavItem>
                  <NavItem current={place === 'settings'} icon={<Icon name="settings" />} onClick={() => setPlace('settings')}>
                    Settings
                  </NavItem>
                </NavList>
                <Text variant="caption">Glyph check ({fontById(font).label}): Il1 · O0 · rn m · bd pq · € 1.240,50</Text>
              </Column>
            </div>
            <Text variant="muted">These settings apply to the navigation preview. Its 14 px labels use weight 500 when selected and 400 otherwise. Icons are 16 px with a {stroke} px stroke.</Text>
          </Column>
          <ItemList aria-label="Project files">
            <ItemRow title="Release notes" description="Updated today" leading={<Icon name="file" />} />
          </ItemList>
          <FormField label="Project name">
            <Input defaultValue="Field notes" />
          </FormField>
        </Section>
        <Column gap="md" width="prose">
          <Prose>
            <h2>Reading</h2>
            <p>Keep the project’s shared plans and decisions in <em>Release notes</em>. Use <code>notes.md</code> for the detailed record.</p>
          </Prose>
          <Text variant="note" mono>git diff notes.md</Text>
          <Separator decorative />
          <Column gap="xs">
            <Heading level={3} size="small">7-step UI type scale</Heading>
            <div className="divide-y divide-line">
              {SCALE_ROWS.map((row) => (
                <div key={row.role} className="grid grid-cols-[6rem_minmax(0,1fr)] items-baseline gap-3 py-2">
                  <span className="font-mono text-2xs text-ink-mute tabular-nums">{row.label}</span>
                  <span className={`min-w-0 truncate ${row.cls}`}>{row.sample}</span>
                </div>
              ))}
            </div>
          </Column>
        </Column>
      </Grid>
    </ShowcaseSection>
  )
}
