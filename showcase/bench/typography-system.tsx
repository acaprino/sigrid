// Isolated bench for Sigrid's Typography system: live switching of body fonts (`applyFont`), heading fonts
// (`applyHeadingFont`), numeric fonts (`applyNumericFont`), all exported type scales (`THEME_TYPE_SCALES`),
// `Heading` levels 1-4 + `display` + `label`, `Text` variants (`body`, `muted`, `kicker`, `mono`, `numeric`,
// `truncate`, `selectable`), `TextList` (unordered + ordered), `Kbd`, and `Shortcut` (plain vs boxed `data-keys`).
import * as React from 'react'
import {
  DEFAULT_FONT,
  DEFAULT_TYPE_SCALE,
  THEME_TYPE_SCALES,
  applyFont,
  applyHeadingFont,
  applyNumericFont,
  fontById,
  isFontId,
  isThemeTypeScale,
  type FontId,
  type ThemeTypeScale,
} from '../../src/index'
import {
  Button,
  Card,
  Cell,
  Cluster,
  Column,
  Count,
  Grid,
  Heading,
  Icon,
  Kbd,
  Select,
  Separator,
  Shortcut,
  Switch,
  Text,
  TextList,
  type SelectOption,
} from '../../src/primitives'
import { FormField, Metric } from '../../src/components'

const BODY_FONT_IDS: readonly FontId[] = [
  'instrument',
  'plex',
  'lexend',
  'atkinson',
  'nunito',
  'serif',
  'geist',
  'system',
]

const BODY_FONT_OPTIONS: readonly SelectOption[] = BODY_FONT_IDS.map((id) => ({
  value: id,
  label: fontById(id).label,
}))

const HEADING_FONT_IDS: readonly FontId[] = [
  'serif',
  'chakra',
  'jakarta',
  'nunito',
  'archivo',
]

const HEADING_FONT_OPTIONS: readonly SelectOption[] = [
  { value: 'inherit', label: 'Inherit body font' },
  ...HEADING_FONT_IDS.map((id) => ({
    value: id,
    label: fontById(id).label,
  })),
]

const NUMERIC_FONT_OPTIONS: readonly SelectOption[] = [
  { value: 'inherit', label: 'Inherit body font' },
  { value: 'plex-mono', label: fontById('plex-mono').label },
  { value: 'geist-mono', label: fontById('geist-mono').label },
  { value: 'figtree', label: fontById('figtree').label },
  { value: 'archivo', label: 'Archivo (108%)' },
  { value: 'serif', label: fontById('serif').label },
]

const TYPE_SCALE_OPTIONS: readonly SelectOption[] = THEME_TYPE_SCALES.map((id) => ({
  value: id,
  label: id.charAt(0).toUpperCase() + id.slice(1),
}))

export default function TypographySystemBench() {
  const [bodyFont, setBodyFont] = React.useState<FontId>(DEFAULT_FONT)
  const [headingFont, setHeadingFont] = React.useState<'inherit' | FontId>('inherit')
  const [numericFont, setNumericFont] = React.useState<'inherit' | FontId>('inherit')
  const [typeScale, setTypeScale] = React.useState<ThemeTypeScale>(DEFAULT_TYPE_SCALE)
  const [boxedKeys, setBoxedKeys] = React.useState(false)
  const [confirmed, setConfirmed] = React.useState(0)
  const scopeRef = React.useRef<HTMLDivElement>(null)

  React.useLayoutEffect(() => {
    const el = scopeRef.current
    if (!el) return
    applyFont(el, bodyFont)
    applyHeadingFont(el, headingFont === 'inherit' ? null : headingFont)
    applyNumericFont(
      el,
      numericFont === 'inherit' ? null : numericFont,
      numericFont === 'archivo' ? { stretch: '108%' } : undefined,
    )
    if (typeScale === DEFAULT_TYPE_SCALE) el.removeAttribute('data-type-scale')
    else el.setAttribute('data-type-scale', typeScale)
    if (boxedKeys) el.setAttribute('data-keys', 'boxed')
    else el.removeAttribute('data-keys')
  }, [bodyFont, headingFont, numericFont, typeScale, boxedKeys])

  const resetDefaults = () => {
    setBodyFont(DEFAULT_FONT)
    setHeadingFont('inherit')
    setNumericFont('inherit')
    setTypeScale(DEFAULT_TYPE_SCALE)
    setBoxedKeys(false)
  }

  return (
    <div ref={scopeRef} data-testid="typography-scope" className="min-w-0">
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1} size="page" data-testid="heading-h1">
            Typography system
          </Heading>
          <Text as="p" variant="muted" data-testid="typography-telemetry">
            body:{bodyFont} heading:{headingFont} numeric:{numericFont} scale:{typeScale} keys:{boxedKeys ? 'boxed' : 'plain'} confirmed:{confirmed}
          </Text>
        </Column>

        {/* Live font and type scale controls */}
        <Column gap="md">
          <Heading level={2} size="section" data-testid="heading-h2">
            Live controls
          </Heading>
          <Grid min="sm" gap="md">
            <Cell>
              <FormField label="Body font">
                <Select
                  aria-label="Body font"
                  options={BODY_FONT_OPTIONS}
                  value={bodyFont}
                  onValueChange={(next) => {
                    if (isFontId(next)) setBodyFont(next)
                  }}
                />
              </FormField>
            </Cell>
            <Cell>
              <FormField label="Heading font">
                <Select
                  aria-label="Heading font"
                  options={HEADING_FONT_OPTIONS}
                  value={headingFont}
                  onValueChange={(next) => {
                    if (next === 'inherit' || isFontId(next)) setHeadingFont(next)
                  }}
                />
              </FormField>
            </Cell>
            <Cell>
              <FormField label="Numeric font">
                <Select
                  aria-label="Numeric font"
                  options={NUMERIC_FONT_OPTIONS}
                  value={numericFont}
                  onValueChange={(next) => {
                    if (next === 'inherit' || isFontId(next)) setNumericFont(next)
                  }}
                />
              </FormField>
            </Cell>
            <Cell>
              <FormField label="Type scale">
                <Select
                  aria-label="Type scale"
                  options={TYPE_SCALE_OPTIONS}
                  value={typeScale}
                  onValueChange={(next) => {
                    if (isThemeTypeScale(next)) setTypeScale(next)
                  }}
                />
              </FormField>
            </Cell>
          </Grid>
          <Cluster gap="md" wrap align="center">
            <Switch checked={boxedKeys} onCheckedChange={setBoxedKeys}>
              Boxed keys
            </Switch>
            <Button variant="outline" onClick={resetDefaults} data-testid="type-reset-btn">
              Reset
            </Button>
          </Cluster>
        </Column>

        <Separator decorative />

        {/* Heading levels 1-4 + display + group label */}
        <Column gap="sm">
          <Heading level={2} size="display" data-testid="heading-display">
            Field notes
          </Heading>
          <Heading level={3} size="card" data-testid="heading-h3">
            Card subheading
          </Heading>
          <Heading level={4} size="small" data-testid="heading-h4">
            Compact headline
          </Heading>
          <Heading level={4} size="label" data-testid="heading-label">
            Group overline
          </Heading>
        </Column>

        <Separator decorative />

        {/* Text variants and TextList */}
        <Column gap="sm">
          <Heading level={2} size="section">
            Text and lists
          </Heading>
          <Text as="p" variant="kicker" data-testid="text-kicker">
            Typography specimen
          </Text>
          <Text as="p" variant="body" data-testid="text-body">
            Clear interface prose keeps generous line height and crisp contrast across light and dark schemes.
          </Text>
          <Text as="p" variant="muted" data-testid="text-muted">
            Secondary guidance stays quiet while maintaining readability on every surface.
          </Text>
          <Text as="p" mono data-testid="text-mono">
            src/styles/theme/typography.css
          </Text>
          <Text as="p" numeric data-testid="text-numeric">
            1,248.90 / 2,400.00
          </Text>
          <Text as="p" truncate data-testid="text-truncate">
            Quarterly workspace typography specification and cross-platform layout verification report for every component in the kit
          </Text>
          <Heading size="small" level={3} truncate icon={<Icon name="file" />} data-testid="heading-truncate">
            Quarterly workspace typography specification and cross-platform layout verification
          </Heading>
          <Text as="p" selectable data-testid="text-selectable">
            Selectable reference token: SIGRID-TYPE-2026
          </Text>
          <TextList
            data-testid="text-list-unordered"
            items={[
              'Proportional body copy',
              null,
              'Tabular numeric figures',
              false,
              'Monospace paths and tokens',
            ]}
          />
          <TextList
            ordered
            data-testid="text-list-ordered"
            items={[
              'Choose a body font',
              'Pair a heading face',
              'Verify tabular figures',
            ]}
          />
        </Column>

        <Separator decorative />

        {/* Kbd, Shortcut (plain vs boxed via data-keys), Metric, Count, and single solid Button */}
        <Column gap="sm">
          <Heading level={2} size="section">
            Keys and preview
          </Heading>
          <Cluster gap="md" wrap align="center">
            <Kbd data-testid="kbd-hint">Esc</Kbd>
            <Shortcut keys={['Ctrl', 'K']} data-testid="shortcut-combo" />
            <Shortcut keys={['G', 'I']} separator="then" data-testid="shortcut-seq" />
          </Cluster>
          <Text as="p" data-testid="kbd-sentence">
            Press <Kbd inText data-testid="kbd-intext">N</Kbd> to add a note.
          </Text>

          <Card
            title="Type specimen"
            description="Live scale and face preview."
            data-testid="type-card"
          >
            <Column gap="md">
              <Metric
                label="Latency p95"
                value="142.8 ms"
                delta={{ value: '-4.2%', direction: 'down' }}
                caption="vs prior"
                variant="plain"
              />
              <Cluster gap="sm" wrap align="center">
                <Button data-testid="type-primary-btn" onClick={() => setConfirmed((n) => n + 1)}>
                  Confirm
                </Button>
                <Count value={1701} label="items" />
              </Cluster>
            </Column>
          </Card>
        </Column>
      </Column>
    </div>
  )
}
