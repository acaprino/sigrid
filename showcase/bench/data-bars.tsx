// Isolated bench for `Sparkbars`, `BarList`, `CategoryBar`, and `Tracker` (behavior, keyboard/pointer/touch
// interaction, motion transitions, monochromatic textures, localization, resizing, RTL and adaptivity).
import * as React from 'react'
import { DEFAULT_WORDS, ITALIAN_WORDS, WordsProvider } from '../../src/index'
import {
  Button,
  Cluster,
  Column,
  Grid,
  Heading,
  Separator,
  Sparkbars,
  Text,
} from '../../src/primitives'
import {
  BarList,
  CategoryBar,
  Tracker,
  type BarListItem,
  type BarListSortOrder,
  type CategorySegment,
  type TrackerSlot,
} from '../../src/components'

const ROUTES_INITIAL: readonly BarListItem[] = [
  { id: 'start', label: '/docs/start', value: 480, icon: 'file' },
  { id: 'charts', label: '/docs/charts', value: 320, icon: 'stats' },
  { id: 'themes', label: '/docs/themes', value: 160, icon: 'palette' },
]

const ROUTES_BOOSTED: readonly BarListItem[] = [
  { id: 'start', label: '/docs/start', value: 220, icon: 'file' },
  { id: 'charts', label: '/docs/charts', value: 540, icon: 'stats' },
  { id: 'themes', label: '/docs/themes', value: 310, icon: 'palette' },
]

const LINK_ITEMS: readonly BarListItem[] = [
  { id: 'safe', label: 'Safe guide', value: 90, href: '#guide' },
  // Unsafe protocol must be neutralized to a non-link row (`div`).
  { id: 'unsafe', label: 'Blocked link', value: 45, href: 'javascript:alert(1)' },
]

const LATENCY_SEGMENTS: readonly CategorySegment[] = [
  { id: 'fast', label: 'Fast', value: 150 },
  { id: 'fair', label: 'Degraded', value: 200 },
  { id: 'slow', label: 'Critical', value: 150 },
]

const UPTIME_SLOTS: readonly TrackerSlot[] = [
  { id: 'd1', label: 'Dec 1', status: 'ok', detail: '100%' },
  { id: 'd2', label: 'Dec 2', status: 'ok', detail: '100%' },
  { id: 'd3', label: 'Dec 3', status: 'degraded', detail: 'p95 480ms' },
  { id: 'd4', label: 'Dec 4', status: 'ok', detail: '100%' },
  { id: 'd5', label: 'Dec 5', status: 'down', detail: '4m failover' },
  { id: 'd6', label: 'Dec 6', status: 'ok', detail: '100%' },
  { id: 'd7', label: 'Dec 7', status: 'empty' },
]

const SELECTABLE_SLOTS: readonly TrackerSlot[] = [
  { id: 's1', label: 'Slot 1', status: 'ok' },
  { id: 's2', label: 'Slot 2', status: 'degraded', detail: 'Slow' },
  { id: 's3', label: 'Slot 3', status: 'down', detail: 'Down' },
  { id: 's4', label: 'Slot 4', status: 'ok' },
]

export default function DataBarsBench() {
  const [lang, setLang] = React.useState<'en' | 'it'>('en')
  const [boosted, setBoosted] = React.useState(false)
  const [sortOrder, setSortOrder] = React.useState<BarListSortOrder>('descending')
  const [selectedRoute, setSelectedRoute] = React.useState<string | null>('start')
  const [markerVal, setMarkerVal] = React.useState(125)
  const [monochrome, setMonochrome] = React.useState(false)
  const [selectedSlot, setSelectedSlot] = React.useState<string | null>('s2')
  const [showEmpty, setShowEmpty] = React.useState(false)

  return (
    <WordsProvider
      locale={lang === 'it' ? 'it-IT' : 'en-US'}
      words={lang === 'it' ? ITALIAN_WORDS : DEFAULT_WORDS}
    >
      <div data-harmony={monochrome ? 'monochromatic' : undefined}>
        <Column gap="lg">
          <Column gap="xs">
            <Heading level={1}>Data bars bench</Heading>
            <Text variant="muted" data-testid="data-bars-telemetry">
              lang:{lang} sort:{sortOrder} route:{selectedRoute ?? 'none'} marker:{markerVal} mono:{monochrome ? 'on' : 'off'} slot:{selectedSlot ?? 'none'} data:{boosted ? 'boosted' : 'base'} empty:{showEmpty ? 'on' : 'off'}
            </Text>
            <Cluster gap="sm" wrap>
              <Button
                variant="outline"
                onClick={() => setLang((prev) => (prev === 'en' ? 'it' : 'en'))}
              >
                Toggle Italian
              </Button>
              <Button
                variant="outline"
                onClick={() => setBoosted((prev) => !prev)}
              >
                Update values
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  setSortOrder((prev) =>
                    prev === 'descending' ? 'ascending' : prev === 'ascending' ? 'none' : 'descending',
                  )
                }
              >
                Cycle sort
              </Button>
              <Button
                variant="outline"
                onClick={() => setMarkerVal((prev) => (prev === 125 ? 375 : 125))}
              >
                Move marker
              </Button>
              <Button
                variant="outline"
                onClick={() => setMonochrome((prev) => !prev)}
              >
                Toggle monochrome
              </Button>
              <Button
                variant="outline"
                onClick={() => setShowEmpty((prev) => !prev)}
              >
                Toggle empty
              </Button>
            </Cluster>
          </Column>

          {/* 1. Sparkbars: positive discrete volume + win/loss negative series. */}
          <Column as="section" gap="md" data-testid="sparkbars-section">
            <Heading level={2}>Sparkbars</Heading>
            <Grid min="xs" gap="md">
              <Column gap="xs" data-testid="sparkbars-volume">
                <Text variant="note">Daily deploys</Text>
                <Sparkbars
                  values={[3, 6, 4, 9, 5, 12]}
                  label="Daily deployments rose to 12"
                  highlightLast
                />
              </Column>
              <Column gap="xs" data-testid="sparkbars-pnl">
                <Text variant="note">Net cash flow</Text>
                <Sparkbars
                  values={[10, -5, 8, -9, 14]}
                  label="Net cash flow across five days"
                  tone="success"
                  negativeTone="danger"
                />
              </Column>
              <Column gap="xs" data-testid="sparkbars-empty">
                <Text variant="note">Empty sparkbars</Text>
                <Sparkbars values={[]} label="Empty series" />
              </Column>
            </Grid>
          </Column>

          <Separator decorative />

          {/* 2. BarList: selectable ranked bars, safe vs unsafe hrefs, and empty state. */}
          <Column as="section" gap="md" data-testid="bar-list-section">
            <Heading level={2}>BarList</Heading>
            <BarList
              aria-label="Top routes"
              items={showEmpty ? [] : boosted ? ROUTES_BOOSTED : ROUTES_INITIAL}
              sortOrder={sortOrder}
              showShare
              selected={selectedRoute}
              onSelect={setSelectedRoute}
            />
            <Heading level={3}>Link rows</Heading>
            <BarList aria-label="Documentation links" items={LINK_ITEMS} hue="teal" />
          </Column>

          <Separator decorative />

          {/* 3. CategoryBar: multi-segment thresholds, marker pin, ticks, partial capacity, and empty state. */}
          <Column as="section" gap="md" data-testid="category-bar-section">
            <Heading level={2}>CategoryBar</Heading>
            <CategoryBar
              aria-label="Latency zones"
              segments={showEmpty ? [] : LATENCY_SEGMENTS}
              showLabels
              formatValue={(v) => `${v} ms`}
              marker={{ value: markerVal, label: 'Current p95' }}
            />
            <Heading level={3}>Quota capacity</Heading>
            <CategoryBar
              aria-label="Storage quota"
              total={500}
              formatValue={(v) => `${v} GB`}
              segments={[
                { id: 'code', label: 'Code', value: 120, hue: 'blue' },
                { id: 'media', label: 'Media', value: 180, hue: 'amber' },
              ]}
            />
          </Column>

          <Separator decorative />

          {/* 4. Tracker: read-only roving strip + selectable touch-safe strip. */}
          <Column as="section" gap="md" data-testid="tracker-section">
            <Heading level={2}>Tracker</Heading>
            <Tracker
              aria-label="API availability"
              title="API Gateway"
              summary="99.4% uptime"
              startLabel="7d ago"
              endLabel="Today"
              data={showEmpty ? [] : UPTIME_SLOTS}
            />
            <Heading level={3}>Selectable checks</Heading>
            <Tracker
              aria-label="Queue checks"
              title="Workers"
              summary="4 checks"
              data={SELECTABLE_SLOTS}
              selected={selectedSlot}
              onSelect={setSelectedSlot}
            />
          </Column>
        </Column>
      </div>
    </WordsProvider>
  )
}
