// Isolated bench for the Motion system (`MotionProvider`, `MotionChoice`, `EaseCurveChoice`,
// `Attention` inside `Card` and wrapping `Button`, and `HoverFollow` pointer tracking).
import * as React from 'react'
import {
  DEFAULT_MOTION_SETTINGS,
  MotionProvider,
  movementMs,
  movementPlays,
  type MotionEase,
} from '../../src/index'
import {
  Attention,
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  Count,
  Heading,
  HoverFollow,
  MotionText,
  Separator,
  Switch,
  Text,
} from '../../src/primitives'
import { EaseCurveChoice, MotionChoice, type KeptMotion } from '../../src/assemblies'

const HOVER_ITEMS = [
  { id: 'press', label: 'Press feedback' },
  { id: 'popup', label: 'Menu entrance' },
  { id: 'list', label: 'List reorder' },
  { id: 'drawer', label: 'Drawer slide' },
] as const

export default function MotionSystemBench() {
  const [motion, setMotion] = React.useState<KeptMotion>({
    enabled: false,
    settings: DEFAULT_MOTION_SETTINGS,
    ease: 'fluent',
    pace: 1,
  })
  const [curve, setCurve] = React.useState<MotionEase>('fluent')
  const [curveAnimated, setCurveAnimated] = React.useState(true)
  const [attentionTrigger, setAttentionTrigger] = React.useState(0)
  const [attentionAnimated, setAttentionAnimated] = React.useState(true)
  const [updateClicks, setUpdateClicks] = React.useState(0)
  const [hoverList, setHoverList] = React.useState<HTMLUListElement | null>(null)
  const [selectedRow, setSelectedRow] = React.useState<string>(HOVER_ITEMS[0].id)
  const [counter, setCounter] = React.useState(128)
  const [morphWord, setMorphWord] = React.useState<'Continue' | 'Confirm'>('Continue')

  const updateMotion = React.useCallback((next: Partial<KeptMotion>) => {
    setMotion((prev) => ({ ...prev, ...next }))
  }, [])

  const pressPlays = movementPlays('press', motion.settings)
  const popupPlays = movementPlays('popup', motion.settings)
  const attentionPlays = movementPlays('attention', motion.settings)

  return (
    <MotionProvider
      animated={motion.enabled}
      ease={motion.ease}
      pace={motion.pace}
      settings={motion.settings}
    >
      <Column gap="lg">
        <Column gap="xs">
          <Heading level={1}>Motion system bench</Heading>
          <Text variant="muted" data-testid="motion-telemetry">
            enabled:{String(motion.enabled)} preset:{motion.settings.preset} ease:{motion.ease} pace:{motion.pace} press:{String(pressPlays)} popup:{String(popupPlays)} attention:{String(attentionPlays)} trigger:{attentionTrigger} updates:{updateClicks} row:{selectedRow}
          </Text>
        </Column>

        {/* MotionChoice: opt-in toggle, folded controls, presets and per-movement switches */}
        <Column as="section" gap="md" data-testid="motion-choice-section">
          <Heading level={2}>Motion settings</Heading>
          <MotionChoice value={motion} onChange={updateMotion} />
        </Column>

        <Separator decorative />

        {/* Standalone EaseCurveChoice with explicit animated toggle */}
        <Column as="section" gap="md" data-testid="ease-curve-section">
          <Heading level={2}>Easing curve selector</Heading>
          <Cluster gap="md" wrap align="center">
            <Switch checked={curveAnimated} onCheckedChange={setCurveAnimated}>
              Animate curve preview
            </Switch>
            <Text variant="note" data-testid="ease-telemetry">
              curve:{curve} animated:{String(curveAnimated)}
            </Text>
          </Cluster>
          <EaseCurveChoice
            label="Easing curve"
            value={curve}
            pace={motion.pace}
            animated={curveAnimated}
            defaultValue="fluent"
            defaultSource="Rich"
            onValueChange={setCurve}
          />
        </Column>

        <Separator decorative />

        {/* Attention: inside Card and wrapping Button (only ONE solid default button on the page to satisfy R3) */}
        <Column as="section" gap="md" data-testid="attention-section">
          <Heading level={2}>Attention passing light</Heading>
          <Cluster gap="md" wrap align="center">
            <Button
              onClick={() => setAttentionTrigger((n) => n + 1)}
              data-testid="trigger-attention"
            >
              Pulse attention
            </Button>
            <Attention
              trigger={attentionTrigger}
              animated={attentionAnimated ? undefined : false}
            >
              <Button
                variant="outline"
                onClick={() => setUpdateClicks((n) => n + 1)}
                data-testid="attention-button"
              >
                Check updates
                <Count
                  value={attentionTrigger}
                  label={(n) => (n === 1 ? 'update' : 'updates')}
                />
              </Button>
            </Attention>
            <Switch checked={attentionAnimated} onCheckedChange={setAttentionAnimated}>
              Allow attention pass
            </Switch>
          </Cluster>

          <Card
            title="Release notes"
            level={3}
            description="Single pass of light across the card surface when a new update arrives."
            end={<Badge tone="info">v{attentionTrigger}</Badge>}
            data-testid="attention-card"
          >
            <Attention
              trigger={attentionTrigger}
              toward="end"
              animated={attentionAnimated ? undefined : false}
            />
            <Text variant="soft">
              Quiet on first render, lights once per increment in Rich mode, and stays off under Calm or when motion is disabled.
            </Text>
          </Card>
        </Column>

        <Separator decorative />

        {/* HoverFollow: shared gliding hover highlight across list rows */}
        <Column as="section" gap="md" data-testid="hover-follow-section">
          <Heading level={2}>Pointer hover glide</Heading>
          <ul
            ref={setHoverList}
            aria-label="Motion hover targets"
            data-testid="hover-follow-list"
            className="flex min-w-0 flex-col gap-1"
          >
            {HOVER_ITEMS.map((item) => {
              const current = selectedRow === item.id
              return (
                <li key={item.id} data-hover-row="" className="rounded-md">
                  <Button
                    variant="ghost"
                    aria-pressed={current}
                    onClick={() => setSelectedRow(item.id)}
                    className="w-full justify-between"
                  >
                    <span>{item.label}</span>
                    <span className="font-mono text-xs tabular-nums">{Math.round(movementMs(item.id === 'list' ? 'row-close' : item.id, motion.settings) * motion.pace)} ms</span>
                  </Button>
                </li>
              )
            })}
            <HoverFollow container={hoverList} rows="[data-hover-row]" as="li" />
          </ul>
        </Column>

        <Separator decorative />

        {/* Motion Primitives: per-digit SlidingDigits and shared-layout TextMorph */}
        <Column as="section" gap="md" data-testid="motion-primitives-section">
          <Heading level={2}>Spring digits and text morph</Heading>
          <Cluster gap="md" wrap align="center">
            <Button
              variant="outline"
              onClick={() => setCounter((n) => n + 13)}
              data-testid="step-sliding-digits"
            >
              Add 13
            </Button>
            <span data-testid="sliding-digits-value" className="text-lg font-semibold">
              <Count figure rolling showZero value={counter} />
            </span>
            <Button
              variant="outline"
              onClick={() => setMorphWord((w) => (w === 'Continue' ? 'Confirm' : 'Continue'))}
              data-testid="toggle-morph-text"
            >
              Toggle label
            </Button>
            <span data-testid="morph-text-value" className="text-lg font-semibold">
              <MotionText by="morph">{morphWord}</MotionText>
            </span>
          </Cluster>
        </Column>
      </Column>
    </MotionProvider>
  )
}
