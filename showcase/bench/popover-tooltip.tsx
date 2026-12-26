// Isolated bench for `Popover*`, `Tooltip`, and scoped portal theme sync (22-level deep dark/RTL/font-numeric
// scope + tinted `TitleBar` override inheritance).
import * as React from 'react'
import { BASE_THEME, DEFAULT_FONT, applyFont, applyNumericFont, applyTheme } from '../../src/index'
import {
  Button,
  Cluster,
  Column,
  DialogContent,
  DialogRoot,
  DialogTitle,
  DialogTrigger,
  Heading,
  Icon,
  Input,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
  Separator,
  Split,
  Text,
  Tooltip,
  type PopoverWidth,
} from '../../src/primitives'
import { FormField } from '../../src/components'
import { TitleBar } from '../../src/layout'

type WidthChoice = 'default' | PopoverWidth

const WIDTH_CHOICES: readonly { id: WidthChoice; label: string }[] = [
  { id: 'default', label: 'Default width' },
  { id: 'sm', label: 'Small width' },
  { id: 'md', label: 'Medium width' },
  { id: 'lg', label: 'Large width' },
  { id: 'xl', label: 'Extra-large width' },
]

const TINTED_BAR_OVERRIDE = {
  '--color-paper': '#14191f',
  '--color-overlay': '#14191f',
} as React.CSSProperties

function DeepNest({ depth, children }: { depth: number; children: React.ReactNode }): React.ReactElement {
  return depth <= 0 ? <>{children}</> : <div><DeepNest depth={depth - 1}>{children}</DeepNest></div>
}

function ScopedDeepPortalProbe() {
  const outer = React.useRef<HTMLDivElement>(null)
  const scope = React.useRef<HTMLElement>(null)

  React.useLayoutEffect(() => {
    if (outer.current) applyNumericFont(outer.current, 'archivo', { stretch: '108%' })
    if (!scope.current) return
    applyFont(scope.current, DEFAULT_FONT, { iconStroke: 1.75 })
    applyTheme(scope.current, { theme: BASE_THEME, scheme: 'dark' })
  }, [])

  return (
    <div ref={outer} data-testid="deep-numeric-outer">
      <section ref={scope} aria-label="Scoped theme" dir="rtl">
        <DeepNest depth={22}>
          <Cluster gap="sm" wrap>
            <DialogRoot>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">Open deep dialog</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Deep</DialogTitle>
              </DialogContent>
            </DialogRoot>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm">Open deep popover</Button>
              </PopoverTrigger>
              <PopoverContent>
                <PopoverHeader>
                  <PopoverTitle>Deep popover</PopoverTitle>
                  <PopoverDescription>Inherits 22-level scoped dark theme and RTL direction.</PopoverDescription>
                </PopoverHeader>
              </PopoverContent>
            </Popover>
          </Cluster>
        </DeepNest>
      </section>
    </div>
  )
}

function TintedTitleBarProbe() {
  const scope = React.useRef<HTMLElement>(null)

  React.useLayoutEffect(() => {
    if (scope.current) applyTheme(scope.current, { theme: BASE_THEME, scheme: 'light' })
  }, [])

  return (
    <section ref={scope} aria-label="Light theme scope" data-testid="light-theme-scope">
      <TitleBar tint="darker" style={TINTED_BAR_OVERRIDE}>
        <DialogRoot>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">Settings</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogTitle>App Settings</DialogTitle>
          </DialogContent>
        </DialogRoot>
      </TitleBar>
    </section>
  )
}

export default function PopoverTooltipBench() {
  const [filterOpen, setFilterOpen] = React.useState(false)
  const [draftQuery, setDraftQuery] = React.useState('contracts')
  const [appliedQuery, setAppliedQuery] = React.useState('contracts')
  const [openCount, setOpenCount] = React.useState(0)
  const [widthChoice, setWidthChoice] = React.useState<WidthChoice>('default')
  const [actionCount, setActionCount] = React.useState(0)
  const [showDeepProbe, setShowDeepProbe] = React.useState(false)
  const [showTintedProbe, setShowTintedProbe] = React.useState(false)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Popover and tooltip bench</Heading>
        <Text variant="muted" data-testid="popover-tooltip-telemetry">
          query:{appliedQuery} width:{widthChoice} opens:{openCount} actions:{actionCount}
        </Text>
      </Column>

      {/* Interactive Popover with Header/Title/Description, focused Input + Button, and shared-id PopoverTrigger hint */}
      <Column gap="sm">
        <Heading level={2}>Interactive popover</Heading>
        <Cluster gap="md" wrap>
          <Popover
            open={filterOpen}
            onOpenChange={(next) => {
              setFilterOpen(next)
              if (next) setOpenCount((n) => n + 1)
            }}
          >
            <PopoverTrigger asChild>
              <Button variant="outline">Filter settings</Button>
            </PopoverTrigger>
            <PopoverContent align="start">
              <Column gap="md">
                <PopoverHeader>
                  <PopoverTitle>Filter settings</PopoverTitle>
                  <PopoverDescription>Narrow workspace entries by keyword or tag.</PopoverDescription>
                </PopoverHeader>
                <FormField label="Filter query">
                  <Input
                    value={draftQuery}
                    onChange={(event) => setDraftQuery(event.target.value)}
                    autoFocus
                  />
                </FormField>
                <Cluster gap="sm" justify="end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDraftQuery('')
                      setAppliedQuery('none')
                      setFilterOpen(false)
                    }}
                  >
                    Reset
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      setAppliedQuery(draftQuery.trim() || 'none')
                      setFilterOpen(false)
                    }}
                  >
                    Apply filter
                  </Button>
                </Cluster>
              </Column>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild hint="Quick info">
              <Button variant="outline" size="icon" aria-label="Quick info">
                <Icon name="info" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start">
              <PopoverHeader>
                <PopoverTitle>Quick info</PopoverTitle>
                <PopoverDescription>Shared trigger id coordinates tooltip hints with popover controls.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Width variants (`default`, `sm`, `md`, `lg`, `xl`) */}
      <Column gap="sm">
        <Heading level={2}>Popover widths</Heading>
        <Cluster gap="md" wrap>
          {WIDTH_CHOICES.map((choice) => (
            <Button
              key={choice.id}
              variant="outline"
              size="sm"
              aria-pressed={widthChoice === choice.id}
              onClick={() => setWidthChoice(choice.id)}
            >
              {choice.label}
            </Button>
          ))}
        </Cluster>
        <Cluster gap="md" wrap>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">Open sized popover</Button>
            </PopoverTrigger>
            <PopoverContent align="start" width={widthChoice === 'default' ? undefined : widthChoice}>
              <Column gap="sm">
                <PopoverHeader>
                  <PopoverTitle>Sized popover</PopoverTitle>
                  <PopoverDescription>Scales cleanly on desktop and clamps inside narrow viewports.</PopoverDescription>
                </PopoverHeader>
                <Text variant="muted">Active width token: {widthChoice}</Text>
              </Column>
            </PopoverContent>
          </Popover>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Tooltips: hover delay (`TOOLTIP_DELAY_MS`), keyboard Tab immediate open, shortcut hint, Escape dismiss */}
      <Column gap="sm">
        <Heading level={2}>Tooltips</Heading>
        <Cluster gap="md" wrap>
          <Button variant="ghost" size="sm" onClick={() => setActionCount((n) => n + 1)}>
            Focus before tooltip
          </Button>
          <Tooltip label="Archive thread" shortcut="E">
            <Button
              variant="outline"
              size="icon"
              aria-label="Archive thread"
              onClick={() => setActionCount((n) => n + 1)}
            >
              <Icon name="archive" />
            </Button>
          </Tooltip>
          <Tooltip label="Share document" shortcut="Ctrl S" side="top">
            <Button
              variant="outline"
              size="icon"
              aria-label="Share document"
              onClick={() => setActionCount((n) => n + 1)}
            >
              <Icon name="share" />
            </Button>
          </Tooltip>
          <Tooltip label="Quick help" delay={120}>
            <Button
              variant="outline"
              size="icon"
              aria-label="Quick help"
              onClick={() => setActionCount((n) => n + 1)}
            >
              <Icon name="help" />
            </Button>
          </Tooltip>
        </Cluster>
        {/* One above the other: the hint of the first lies over the second. */}
        <Column gap="sm" align="start">
          {['Copy the address', 'Copy the number'].map((name) => (
            <Tooltip key={name} label={name}>
              <Button variant="outline" size="icon" aria-label={name} onClick={() => setActionCount((n) => n + 1)}>
                <Icon name="copy" />
              </Button>
            </Tooltip>
          ))}
        </Column>
      </Column>

      <Separator decorative />

      {/* Viewport edge collision & animated popup positioning */}
      <Column gap="sm">
        <Heading level={2}>Edge collision</Heading>
        <Split gap="md">
          <Text variant="muted">
            Anchored at the trailing edge so collision handling keeps the card inside viewport edges.
          </Text>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline">Edge popover</Button>
            </PopoverTrigger>
            <PopoverContent animated side="bottom" align="center">
              <PopoverHeader>
                <PopoverTitle>Edge collision</PopoverTitle>
                <PopoverDescription>Flips above near the bottom edge and shifts inward from viewport sides.</PopoverDescription>
              </PopoverHeader>
            </PopoverContent>
          </Popover>
        </Split>
      </Column>

      <Separator decorative />

      {/* Conditional scoped portal theme sync probes (unmounted at rest so auditPage stays clean) */}
      <Column gap="sm">
        <Heading level={2}>Scoped portal theme sync</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showDeepProbe}
            onClick={() => setShowDeepProbe((v) => !v)}
          >
            Toggle deep scoped probe
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showTintedProbe}
            onClick={() => setShowTintedProbe((v) => !v)}
          >
            Toggle tinted TitleBar probe
          </Button>
        </Cluster>
        {showDeepProbe ? <ScopedDeepPortalProbe /> : null}
        {showTintedProbe ? <TintedTitleBarProbe /> : null}
      </Column>
    </Column>
  )
}
