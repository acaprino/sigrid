// Isolated bench for Sigrid's semantic Icons system (`IconProvider`, `useIconPack`, `<Icon />`, `<MorphIcon />`):
// exercises live switching across 6 official icon packs (Dreamdiver, Lucide, Tabler, Phosphor, Carbon, Fluent UI),
// representative semantic icon categories (navigation, actions, status, directional arrows, filled heart/star),
// internal chrome glyph inheritance (`Select`), `MorphIcon` (`plus` & `menu`) active morphing, RTL mirroring and touch.
import * as React from 'react'
import { IconProvider, useIconPack, type IconPack } from '../../src/index'
import { DREAMDIVER_ICONS } from '../../src/icons-dreamdiver'
import { LUCIDE_ICONS } from '../../src/icons-lucide'
import { TABLER_ICONS } from '../../src/icons-tabler'
import { PHOSPHOR_ICONS } from '../../src/icons-phosphor'
import { CARBON_ICONS } from '../../src/icons-carbon'
import { FLUENT_ICONS } from '../../src/icons-fluent'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Grid,
  Heading,
  Icon,
  MorphIcon,
  Select,
  Separator,
  Text,
  type IconName,
} from '../../src/primitives'

type BenchPackId = 'dreamdiver' | 'lucide' | 'tabler' | 'phosphor' | 'carbon' | 'fluent'

type PackEntry = {
  readonly id: BenchPackId
  readonly label: string
  readonly pack: IconPack
}

const PACKS: readonly PackEntry[] = [
  { id: 'dreamdiver', label: DREAMDIVER_ICONS.label, pack: DREAMDIVER_ICONS },
  { id: 'lucide', label: LUCIDE_ICONS.label, pack: LUCIDE_ICONS },
  { id: 'tabler', label: TABLER_ICONS.label, pack: TABLER_ICONS },
  { id: 'phosphor', label: PHOSPHOR_ICONS.label, pack: PHOSPHOR_ICONS },
  { id: 'carbon', label: CARBON_ICONS.label, pack: CARBON_ICONS },
  { id: 'fluent', label: FLUENT_ICONS.label, pack: FLUENT_ICONS },
]

const PACK_BY_ID: Readonly<Record<BenchPackId, IconPack>> = {
  dreamdiver: DREAMDIVER_ICONS,
  lucide: LUCIDE_ICONS,
  tabler: TABLER_ICONS,
  phosphor: PHOSPHOR_ICONS,
  carbon: CARBON_ICONS,
  fluent: FLUENT_ICONS,
}

const PACK_OPTIONS = PACKS.map((entry) => ({
  value: entry.id,
  label: entry.label,
}))

function isBenchPackId(value: string): value is BenchPackId {
  return Object.prototype.hasOwnProperty.call(PACK_BY_ID, value)
}

type SemanticCategory = 'Navigation' | 'Actions' | 'Status' | 'Arrows' | 'Filled'

type SemanticSpecimen = {
  readonly id: string
  readonly name: IconName
  readonly label: string
  readonly category: SemanticCategory
  readonly supportsFilled?: boolean
}

const SEMANTIC_ICONS: readonly SemanticSpecimen[] = [
  // Navigation
  { id: 'home', name: 'home', label: 'Home', category: 'Navigation' },
  { id: 'inbox', name: 'inbox', label: 'Inbox', category: 'Navigation' },
  { id: 'settings', name: 'settings', label: 'Settings', category: 'Navigation' },
  { id: 'search', name: 'search', label: 'Search', category: 'Navigation' },
  // Actions
  { id: 'plus', name: 'plus', label: 'Add', category: 'Actions' },
  { id: 'delete', name: 'delete', label: 'Delete', category: 'Actions' },
  { id: 'copy', name: 'copy', label: 'Copy', category: 'Actions' },
  { id: 'download', name: 'download', label: 'Download', category: 'Actions' },
  // Status
  { id: 'check', name: 'check', label: 'Check', category: 'Status' },
  { id: 'info', name: 'info', label: 'Info', category: 'Status' },
  { id: 'alert', name: 'alert', label: 'Alert', category: 'Status' },
  { id: 'error', name: 'error', label: 'Error', category: 'Status' },
  // Directional arrows
  { id: 'back', name: 'back', label: 'Back', category: 'Arrows' },
  { id: 'forward', name: 'forward', label: 'Forward', category: 'Arrows' },
  { id: 'moveLeft', name: 'moveLeft', label: 'Left', category: 'Arrows' },
  { id: 'moveRight', name: 'moveRight', label: 'Right', category: 'Arrows' },
  // Filled heart and star
  { id: 'love', name: 'love', label: 'Heart', category: 'Filled', supportsFilled: true },
  { id: 'favorite', name: 'favorite', label: 'Star', category: 'Filled', supportsFilled: true },
]

function ActivePackTelemetry({
  filled,
  plusActive,
  menuActive,
}: {
  filled: boolean
  plusActive: boolean
  menuActive: boolean
}) {
  const pack = useIconPack()
  return (
    <Text variant="muted" data-testid="icons-telemetry">
      pack:{pack.id} filled:{String(filled)} plus:{String(plusActive)} menu:{String(menuActive)}
    </Text>
  )
}

export default function IconsSystemBench() {
  const [packId, setPackId] = React.useState<BenchPackId>('dreamdiver')
  const [filled, setFilled] = React.useState(true)
  const [plusActive, setPlusActive] = React.useState(false)
  const [menuActive, setMenuActive] = React.useState(false)

  const activePack = PACK_BY_ID[packId]

  const resetDefaults = () => {
    setPackId('dreamdiver')
    setFilled(true)
    setPlusActive(false)
    setMenuActive(false)
  }

  return (
    <IconProvider pack={activePack}>
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>Icons system bench</Heading>
          <ActivePackTelemetry
            filled={filled}
            plusActive={plusActive}
            menuActive={menuActive}
          />
        </Column>

        {/* Live IconProvider switcher across 6 official icon packs + internal Select chrome */}
        <Column gap="sm">
          <Heading level={2}>Icon packs</Heading>
          <Select
            aria-label="Icon pack"
            options={PACK_OPTIONS}
            value={packId}
            onValueChange={(next) => {
              if (isBenchPackId(next)) setPackId(next)
            }}
          />
          <Cluster gap="sm" wrap align="center" data-testid="pack-buttons">
            {PACKS.map((entry) => (
              <Button
                key={entry.id}
                variant="outline"
                aria-pressed={packId === entry.id}
                onClick={() => setPackId(entry.id)}
                data-testid={`pack-btn-${entry.id}`}
              >
                {entry.label}
              </Button>
            ))}
          </Cluster>
        </Column>

        <Separator decorative />

        {/* Representative semantic icon grid */}
        <Column gap="sm">
          <Heading level={2}>Semantic icons</Heading>
          <Cluster gap="sm" wrap align="center">
            <Button onClick={resetDefaults} data-testid="reset-icons-btn">
              <Icon name="refresh" />
              Reset
            </Button>
            <Button
              variant="outline"
              aria-pressed={filled}
              onClick={() => setFilled((value) => !value)}
              data-testid="toggle-filled-btn"
            >
              <Icon name="love" filled={filled} />
              Filled heart/star
            </Button>
            <Badge tone="info" data-testid="pack-badge">
              {activePack.label}
            </Badge>
          </Cluster>

          <Grid min="xs" gap="sm" as="ul" aria-label="Semantic icon grid" data-testid="semantic-icon-grid">
            {SEMANTIC_ICONS.map((item) => {
              const isFilled = item.supportsFilled === true && filled
              return (
                <Column
                  key={item.id}
                  as="li"
                  gap="xs"
                  pad="sm"
                  data-testid={`icon-tile-${item.id}`}
                  data-icon-category={item.category}
                >
                  <Cluster gap="sm" align="center" wrap={false}>
                    <Icon name={item.name} filled={isFilled} />
                    <Text variant="strong" truncate>
                      {item.label}
                    </Text>
                  </Cluster>
                  <Text variant="note" truncate>
                    {item.category}
                  </Text>
                </Column>
              )
            })}
          </Grid>
        </Column>

        <Separator decorative />

        {/* Geometric MorphIcon toggle specimens (`plus` and `menu`) */}
        <Column gap="sm">
          <Heading level={2}>Morph toggles</Heading>
          <Card title="MorphIcon controls" description="Toggle geometric plus and menu icons.">
            <Cluster gap="sm" wrap align="center">
              <Button
                variant="outline"
                aria-pressed={plusActive}
                onClick={() => setPlusActive((value) => !value)}
                data-testid="morph-plus-btn"
              >
                <MorphIcon name="plus" active={plusActive} data-testid="morph-plus-icon" />
                {plusActive ? 'Close plus' : 'Open plus'}
              </Button>
              <Button
                variant="outline"
                aria-pressed={menuActive}
                onClick={() => setMenuActive((value) => !value)}
                data-testid="morph-menu-btn"
              >
                <MorphIcon name="menu" active={menuActive} data-testid="morph-menu-icon" />
                {menuActive ? 'Close menu' : 'Open menu'}
              </Button>
            </Cluster>
          </Card>
        </Column>
      </Column>
    </IconProvider>
  )
}
