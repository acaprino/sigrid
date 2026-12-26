// Isolated bench for the Color system (OKLCH seed palettes, 4 harmonies, 3 vividness tones, light/dark schemes,
// ColorMatch, ColorPicker, Swatches, semantic tokens and forced-colors resilience).
import * as React from 'react'
import {
  COLORS,
  applyTheme,
  colorPalette,
  presetTone,
  type ColorHarmony,
  type ThemeScheme,
  type ThemeTone,
} from '../../src/index'
import { Badge, Button, Card, Cluster, Column, Heading, Input, Separator, Swatches, Switch, Text } from '../../src/primitives'
import { ColorPicker, FormField } from '../../src/components'
import { ColorMatch } from '../../src/assemblies'

const PRESET_SWATCHES = [
  { color: COLORS[10], label: 'Cobalt' },
  { color: COLORS[6], label: 'Teal' },
  { color: COLORS[14], label: 'Plum' },
  { color: COLORS[1], label: 'Vermilion' },
  { color: COLORS[4], label: 'Forest' },
] as const

const COLOR_MATCH_TEXT = {
  color: 'Brand colour',
  harmony: 'Colour harmony',
  spot: 'Spot colour',
  auto: 'Auto',
  own: 'Custom',
  none: 'None',
  tone: 'Vividness',
  sample: {
    action: 'Save',
    chosen: 'Inbox',
    row: 'Archive',
    due: 'Due today',
    running: 'Syncing',
  },
} as const

export default function ColorSystemBench() {
  const [seed, setSeed] = React.useState<string>(COLORS[10])
  const [harmony, setHarmony] = React.useState<ColorHarmony>('complementary')
  const [spot, setSpot] = React.useState<string | null | undefined>(undefined)
  const [tone, setTone] = React.useState<ThemeTone | null>(presetTone('balanced'))
  const [scheme, setScheme] = React.useState<ThemeScheme>('light')
  const [enabled, setEnabled] = React.useState(true)
  const [folder, setFolder] = React.useState('#0f766e')

  React.useLayoutEffect(() => {
    applyTheme(document.documentElement, {
      theme: colorPalette({ id: 'bench-color', label: 'Bench color', color: seed, harmony, spot }),
      scheme,
      tone,
    })
  }, [seed, harmony, spot, tone, scheme])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Color system bench</Heading>
        <Text variant="muted" data-testid="color-telemetry">
          seed:{seed} harmony:{harmony} spot:{spot === undefined ? 'auto' : spot === null ? 'none' : spot} scheme:{scheme}
        </Text>
      </Column>

      {/* Scheme switcher & standalone ColorPicker + Swatches */}
      <Column gap="sm">
        <Heading level={2}>Seed picker and scheme</Heading>
        <Cluster gap="sm" wrap align="center">
          <Button
            variant="outline"
            onClick={() => setScheme((s) => (s === 'light' ? 'dark' : 'light'))}
          >
            Switch scheme ({scheme})
          </Button>
          <ColorPicker
            aria-label="Seed color picker"
            value={seed}
            harmony={harmony}
            onValueChange={setSeed}
            closeOnSelect
          />
        </Cluster>
        <FormField label="Folder colour">
          <ColorPicker value={folder} onValueChange={setFolder} />
        </FormField>
        <Swatches
          label="Quick seed swatches"
          colors={PRESET_SWATCHES.map((item) => item.color)}
          value={seed}
          onChange={setSeed}
        />
      </Column>

      <Separator decorative />

      {/* Full ColorMatch control (seed, 4 harmonies, spot, 3 vividness tones) */}
      <Column gap="sm">
        <Heading level={2}>ColorMatch</Heading>
        <div data-primary-free="">
          <ColorMatch
            colors={PRESET_SWATCHES}
            color={seed}
            harmony={harmony}
            spot={spot}
            tone={tone}
            scheme={scheme}
            onColor={setSeed}
            onHarmony={setHarmony}
            onSpot={setSpot}
            onTone={setTone}
            text={COLOR_MATCH_TEXT}
          />
        </div>
      </Column>

      <Separator decorative />

      {/* Live semantic consumer surfaces checked by auditPage */}
      <Column gap="sm">
        <Heading level={2}>Live semantic surfaces</Heading>
        <Card title="Surface contrast preview" description="Every token updates live from the seed and harmony.">
          <Column gap="sm">
            <Cluster gap="sm" wrap align="center">
              <Button data-testid="semantic-primary">Primary action</Button>
              <Button variant="outline">Outline action</Button>
              <Button variant="secondary">Secondary</Button>
              <Badge tone="info">Info</Badge>
              <Badge tone="spot">Spot</Badge>
              <Badge tone="success">Verified</Badge>
              <Badge tone="warning">Pending</Badge>
              <Badge tone="danger">Blocked</Badge>
            </Cluster>
            <Cluster gap="sm" wrap align="center">
              <Input aria-label="Sample input" defaultValue="Contrast check" />
              <Switch checked={enabled} onCheckedChange={setEnabled}>Active rule</Switch>
            </Cluster>
          </Column>
        </Card>
      </Column>
    </Column>
  )
}
