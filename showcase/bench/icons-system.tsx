// Isolated bench for Sigrid's semantic Icons system (`IconProvider`, `useIconPack`, `<Icon />`, `<MorphIcon />`):
// exercises live switching across 6 official icon packs (Dreamdiver, Lucide, Tabler, Phosphor, Carbon, Fluent UI),
// representative semantic icon categories (navigation, actions, status, directional arrows, filled heart/star),
// internal chrome glyph inheritance (`Select`), `MorphIcon` (`plus` & `menu`) active morphing, RTL mirroring and touch,
// and the drawing a set made for each size (`home` at 14, 16, 20, 24 and 48px, and one icon that changes size live).
import * as React from 'react'
import {
  ICON_STROKE_LIMITS,
  IconProvider,
  useIconPack,
  useIconSettings,
  type IconPack,
  type IconSecondaryTone,
  type IconStrokeCap,
} from '../../src/index'
import { DREAMDIVER_ICONS } from '../../src/icons-dreamdiver'
import { LUCIDE_ICONS } from '../../src/icons-lucide'
import { TABLER_ICONS } from '../../src/icons-tabler'
import { PHOSPHOR_ICONS } from '../../src/icons-phosphor'
import { CARBON_ICONS } from '../../src/icons-carbon'
import { FLUENT_ICONS } from '../../src/icons-fluent'
import { OMAKASE_ICONS } from '../../src/icons-omakase'
import { OMAKASE_ICONS as OMAKASE_SHARP_DUOTONE } from '../../src/icon-variants/omakase-sharp-duotone'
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

type BenchPackId = 'dreamdiver' | 'lucide' | 'tabler' | 'phosphor' | 'carbon' | 'fluent' | 'omakase'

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
  { id: 'omakase', label: OMAKASE_ICONS.label, pack: OMAKASE_ICONS },
]

const PACK_BY_ID: Readonly<Record<BenchPackId, IconPack>> = {
  dreamdiver: DREAMDIVER_ICONS,
  lucide: LUCIDE_ICONS,
  tabler: TABLER_ICONS,
  phosphor: PHOSPHOR_ICONS,
  carbon: CARBON_ICONS,
  fluent: FLUENT_ICONS,
  omakase: OMAKASE_ICONS,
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
  sharpDuotone,
}: {
  filled: boolean
  plusActive: boolean
  menuActive: boolean
  sharpDuotone: boolean
}) {
  const pack = useIconPack()
  const settings = useIconSettings()
  return (
    <Text variant="muted" data-testid="icons-telemetry">
      pack:{pack.id} filled:{String(filled)} plus:{String(plusActive)} menu:{String(menuActive)} stroke:{settings.strokeWidth ?? ICON_STROKE_LIMITS.default} cap:{settings.cap ?? 'pack'} duotone:{String(sharpDuotone)}
    </Text>
  )
}

export default function IconsSystemBench() {
  const [packId, setPackId] = React.useState<BenchPackId>('dreamdiver')
  const [filled, setFilled] = React.useState(true)
  const [plusActive, setPlusActive] = React.useState(false)
  const [menuActive, setMenuActive] = React.useState(false)
  const [strokeWidth, setStrokeWidth] = React.useState<number | undefined>(undefined)
  const [cap, setCap] = React.useState<IconStrokeCap | undefined>(undefined)
  const [secondaryTone, setSecondaryTone] = React.useState<IconSecondaryTone | undefined>(undefined)
  const [sharpDuotone, setSharpDuotone] = React.useState(false)
  const [large, setLarge] = React.useState(false)

  const activePack = packId === 'omakase' && sharpDuotone ? OMAKASE_SHARP_DUOTONE : PACK_BY_ID[packId]

  const resetDefaults = () => {
    setPackId('dreamdiver')
    setFilled(true)
    setPlusActive(false)
    setMenuActive(false)
    setStrokeWidth(undefined)
    setCap(undefined)
    setSecondaryTone(undefined)
    setSharpDuotone(false)
    setLarge(false)
  }

  return (
    <IconProvider
      pack={activePack}
      strokeWidth={strokeWidth}
      cap={cap}
      secondaryTone={secondaryTone}
      secondaryOpacity={sharpDuotone ? 0.45 : undefined}
    >
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>Icons system bench</Heading>
          <ActivePackTelemetry
            filled={filled}
            plusActive={plusActive}
            menuActive={menuActive}
            sharpDuotone={sharpDuotone}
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
            <Button
              variant="outline"
              aria-pressed={strokeWidth === 2}
              onClick={() => {
                const next = strokeWidth === 2 ? undefined : 2
                setStrokeWidth(next)
                setCap(next ? 'square' : undefined)
              }}
              data-testid="toggle-stroke-btn"
            >
              Bold square stroke
            </Button>
            <Button
              variant="outline"
              aria-pressed={sharpDuotone}
              onClick={() => {
                setPackId('omakase')
                setSharpDuotone((prev) => {
                  const next = !prev
                  setSecondaryTone(next ? 'accent' : undefined)
                  return next
                })
              }}
              data-testid="toggle-omakase-duotone-btn"
            >
              Omakase sharp duotone
            </Button>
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

        {/* One icon at each size: a set with a drawing per size gives each its own, the others resize their one */}
        <Column gap="sm">
          <Heading level={2}>Sizes</Heading>
          <Cluster gap="md" wrap align="center" data-testid="fit-sizes">
            <span data-testid="fit-14"><Icon name="home" className="size-3.5" /></span>
            <span data-testid="fit-16"><Icon name="home" /></span>
            <span data-testid="fit-20"><Icon name="home" className="size-5" /></span>
            <span data-testid="fit-24"><Icon name="home" className="size-6" /></span>
            <span data-testid="fit-48"><Icon name="home" className="size-12" /></span>
            <span data-testid="fit-16-filled"><Icon name="favorite" filled /></span>
            <span data-testid="fit-24-filled"><Icon name="favorite" filled className="size-6" /></span>
            <Button variant="outline" aria-pressed={large} onClick={() => setLarge((value) => !value)} data-testid="toggle-fit-size-btn">
              <Icon name="home" className={large ? 'size-6' : 'size-4'} />
              {large ? '24px' : '16px'}
            </Button>
          </Cluster>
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
