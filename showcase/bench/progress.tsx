// Isolated bench for `Progress`, `ProgressRing`, `ProgressSegments`, `Skeleton` and `Loading`
// (ring geometry/round-cap bounds/mood tracks, live determinate & indeterminate bars, discrete step segments,
// geometry-preserving skeletons, delayed anti-flash `Loading`, non-blocking status and narrow/touch adaptivity).
import * as React from 'react'
import {
  Avatar,
  Button,
  Card,
  Cell,
  Cluster,
  Column,
  Heading,
  Loading,
  Progress,
  ProgressRing,
  ProgressSegments,
  Separator,
  Skeleton,
  Text,
} from '../../src/primitives'

type RingPresetId = 'weekly-lg' | 'zero-md' | 'tiny-md' | 'complete-sm' | 'error-sm' | 'indeterminate-sm'

type RingPreset = {
  readonly id: RingPresetId
  readonly buttonLabel: string
  readonly size: 'sm' | 'md' | 'lg'
  readonly ariaLabel: string
  readonly value: number | null
  readonly max?: number
  readonly caption?: string
  readonly status?: 'error'
  readonly children?: string
}

const RING_PRESET_ORDER: readonly RingPresetId[] = [
  'weekly-lg',
  'zero-md',
  'tiny-md',
  'complete-sm',
  'error-sm',
  'indeterminate-sm',
]

const RING_PRESETS: Record<RingPresetId, RingPreset> = {
  'weekly-lg': {
    id: 'weekly-lg',
    buttonLabel: 'Weekly 18.4/30',
    size: 'lg',
    ariaLabel: 'Distance this week',
    value: 18.4,
    max: 30,
    caption: 'km of 30 this week',
    children: '18.4',
  },
  'zero-md': {
    id: 'zero-md',
    buttonLabel: 'Zero 0%',
    size: 'md',
    ariaLabel: 'Upload',
    value: 0,
  },
  'tiny-md': {
    id: 'tiny-md',
    buttonLabel: 'Tiny 0.5%',
    size: 'md',
    ariaLabel: 'Upload',
    value: 0.5,
    max: 100,
  },
  'complete-sm': {
    id: 'complete-sm',
    buttonLabel: 'Done 100%',
    size: 'sm',
    ariaLabel: 'Upload',
    value: 100,
  },
  'error-sm': {
    id: 'error-sm',
    buttonLabel: 'Error 40%',
    size: 'sm',
    ariaLabel: 'Upload',
    value: 40,
    status: 'error',
  },
  'indeterminate-sm': {
    id: 'indeterminate-sm',
    buttonLabel: 'Indeterminate',
    size: 'sm',
    ariaLabel: 'Upload',
    value: null,
  },
}

const SEGMENT_MAX = 5
const CHAPTERS = Array.from({ length: 30 }, (_, i) => ({ value: 0.02, done: i < 24 }))

export default function ProgressBench() {
  const [ringPreset, setRingPreset] = React.useState<RingPresetId>('weekly-lg')
  const [linearValue, setLinearValue] = React.useState(35)
  const [linearError, setLinearError] = React.useState(false)
  const [segmentStep, setSegmentStep] = React.useState(2)
  const [segmentError, setSegmentError] = React.useState(false)
  const [feedLoading, setFeedLoading] = React.useState(true)
  const [delayedLoading, setDelayedLoading] = React.useState(false)
  const [pings, setPings] = React.useState(0)

  const ring = RING_PRESETS[ringPreset]

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Progress bench</Heading>
        <Text variant="muted" data-testid="progress-telemetry">
          ring:{ringPreset} linear:{linearValue} linearErr:{String(linearError)} seg:{segmentStep}/{SEGMENT_MAX} feed:{feedLoading ? 'loading' : 'ready'} delayed:{delayedLoading ? 'loading' : 'ready'} pings:{pings}
        </Text>
      </Column>

      {/* ProgressRing: lg single-ring hero + interactive state switches (zero solid buttons here). */}
      <Column gap="md" data-testid="ring-section">
        <Heading level={2}>Progress ring</Heading>
        <Column align="start" gap="md" data-testid="ring-stage">
          <ProgressRing
            size={ring.size}
            aria-label={ring.ariaLabel}
            value={ring.value}
            max={ring.max}
            showValue
            caption={ring.caption}
            status={ring.status}
          >
            {ring.children}
          </ProgressRing>
        </Column>
        <Cluster gap="sm" wrap>
          {RING_PRESET_ORDER.map((id) => {
            const preset = RING_PRESETS[id]
            return (
              <Button
                key={id}
                variant="outline"
                aria-pressed={ringPreset === id}
                onClick={() => setRingPreset(id)}
              >
                {preset.buttonLabel}
              </Button>
            )
          })}
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Linear Progress: determinate bar with live updates (the ONLY solid button on the page, R3) + indeterminate bar. */}
      <Column gap="md" data-testid="linear-section">
        <Heading level={2}>Linear progress</Heading>
        <Column gap="sm">
          <Progress
            value={linearValue}
            max={100}
            showValue
            status={linearError ? 'error' : undefined}
            aria-label="File sync"
          />
          <Progress value={null} size="sm" aria-label="Background indexing" />
        </Column>
        <Cluster gap="sm" wrap>
          <Button
            onClick={() => {
              setLinearError(false)
              setLinearValue((v) => Math.min(100, v + 25))
            }}
          >
            Advance +25%
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setLinearError(false)
              setLinearValue(0)
            }}
          >
            Reset sync
          </Button>
          <Button
            variant="outline"
            aria-pressed={linearError}
            onClick={() => setLinearError((v) => !v)}
          >
            Fail sync
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* ProgressSegments: discrete step blocks with forward/back/error/reset controls. */}
      <Column gap="md" data-testid="segments-section">
        <Heading level={2}>Segmented progress</Heading>
        <ProgressSegments
          value={segmentStep}
          max={SEGMENT_MAX}
          showValue
          status={segmentError ? 'error' : undefined}
          valueText={!segmentError && segmentStep < SEGMENT_MAX ? `${segmentStep} of ${SEGMENT_MAX} steps` : undefined}
          aria-label="Onboarding steps"
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            disabled={segmentStep <= 0}
            onClick={() => {
              setSegmentError(false)
              setSegmentStep((s) => Math.max(0, s - 1))
            }}
          >
            Previous step
          </Button>
          <Button
            variant="outline"
            disabled={segmentStep >= SEGMENT_MAX}
            onClick={() => {
              setSegmentError(false)
              setSegmentStep((s) => Math.min(SEGMENT_MAX, s + 1))
            }}
          >
            Next step
          </Button>
          <Button
            variant="outline"
            aria-pressed={segmentError}
            onClick={() => setSegmentError((v) => !v)}
          >
            Fail steps
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setSegmentError(false)
              setSegmentStep(0)
            }}
          >
            Reset steps
          </Button>
        </Cluster>
      </Column>

      {/* Thirty short parts worth less than 1 in all, 24 done: the bar fills its row and is not complete. */}
      <Column data-testid="parts-section">
        <ProgressSegments aria-label="Chapters read" parts={CHAPTERS} valueText="24 of 30 chapters" />
      </Column>

      <Separator decorative />

      {/* Skeleton & Loading: immediate geometry-matched placeholder + delayed anti-flash placeholder + non-blocking probe. */}
      <Column gap="md" data-testid="skeleton-section">
        <Heading level={2}>Skeleton and loading</Heading>
        <Card pad="lg" data-testid="feed-card">
          {feedLoading ? (
            <Loading label="Loading activity feed" immediate>
              <Cluster gap="sm" align="center" wrap={false}>
                <Skeleton shape="round" width={36} />
                <Cell grow>
                  <Column gap="xs">
                    <Skeleton width="65%" line />
                    <Skeleton width="45%" line />
                  </Column>
                </Cell>
              </Cluster>
            </Loading>
          ) : (
            <Cluster gap="sm" align="center" wrap={false} data-testid="feed-loaded">
              <Avatar name="Ada Lovelace" size="md" />
              <Cell grow>
                <Column gap="xs">
                  <Text variant="strong" truncate>Weekly sync completed</Text>
                  <Text variant="muted" truncate>18.4 km logged across 5 sessions</Text>
                </Column>
              </Cell>
            </Cluster>
          )}
        </Card>

        <Card pad="lg" data-testid="delayed-card">
          {delayedLoading ? (
            <Loading label="Loading telemetry summary">
              <Column gap="xs">
                <Skeleton width="55%" line />
                <Skeleton width={280} height={24} />
              </Column>
            </Loading>
          ) : (
            <Column gap="xs" data-testid="delayed-loaded">
              <Text variant="strong" truncate>Telemetry summary ready</Text>
              <Text variant="muted" truncate>All checkpoints verified</Text>
            </Column>
          )}
        </Card>

        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            aria-pressed={feedLoading}
            onClick={() => setFeedLoading((v) => !v)}
          >
            Toggle feed loading
          </Button>
          <Button
            variant="outline"
            aria-pressed={delayedLoading}
            onClick={() => setDelayedLoading((v) => !v)}
          >
            Toggle delayed load
          </Button>
          <Button variant="outline" onClick={() => setPings((n) => n + 1)}>
            Ping while loading
          </Button>
        </Cluster>
      </Column>
    </Column>
  )
}
