// Lazy-loaded showcase preview of `@acaprino/sigrid/motion` so the main showcase bundle stays free of static `motion` imports.
import * as React from 'react'
import { Badge, Button, Cluster, Column, Icon, MotionText, Progress, Rating, Separator, Split, Switch, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import {
  BorderTrail,
  GlowEffect,
  MorphingPopover,
  MorphingPopoverContent,
  MorphingPopoverTrigger,
  MotionDock,
  MotionDockIcon,
  MotionDockItem,
  MotionDockLabel,
  SlidingNumber,
  Spotlight,
  TextLoop,
  TextScramble,
  TextShimmer,
  Tilt,
  ToolbarDynamic,
  TransitionPanel,
} from '../src/motion'

const views = ['List', 'Board', 'Grid'] as const
type View = (typeof views)[number]
const files = [
  { name: 'Brief', icon: 'fileText', status: 'Draft', tone: 'info' },
  { name: 'Cover', icon: 'image', status: 'Review', tone: 'warning' },
  { name: 'Trailer', icon: 'video', status: 'Ready', tone: 'success' },
] as const

function WorkspacePreview() {
  const [view, setView] = React.useState<View>('List')
  const [savedView, setSavedView] = React.useState<View>()
  const [rating, setRating] = React.useState(3.5)
  const saved = savedView === view
  return (
    <Column gap="lg">
      <Split>
        <ToggleGroup aria-label="Sample view" value={view} onValueChange={setView}>
          {views.map((name) => <ToggleGroupItem key={name} value={name}>{name}</ToggleGroupItem>)}
        </ToggleGroup>
        <Button size="sm" className="w-24" magnetic pop aria-label="Save view" aria-pressed={saved} onAction={() => setSavedView(saved ? undefined : view)}>
          <Icon name="favorite" filled={saved} />
          <MotionText by="morph">{saved ? 'Saved' : 'Save'}</MotionText>
        </Button>
      </Split>
      <TransitionPanel activeIndex={views.indexOf(view)} className="min-h-24">
        <Column>
          {files.map(({ name, icon, status, tone }) => (
            <Split key={name}>
              <Cluster><Icon name={icon} /><Text>{name}</Text></Cluster>
              <Badge tone={tone}>{status}</Badge>
            </Split>
          ))}
        </Column>
        <Cluster wrap={false} justify="between">
          {files.map(({ name, icon, status, tone }) => (
            <Column key={name} align="start" gap="md">
              <Badge tone={tone}>{status}</Badge>
              <Cluster gap="xs" wrap={false}><Icon name={icon} /><Text>{name}</Text></Cluster>
            </Column>
          ))}
        </Cluster>
        <Cluster wrap={false} justify="between">
          {files.map(({ name, icon, status, tone }) => (
            <Column key={name} align="center">
              <Icon name={icon} className="size-6" />
              <Text>{name}</Text>
              <Badge tone={tone}>{status}</Badge>
            </Column>
          ))}
        </Cluster>
      </TransitionPanel>
      <Column gap="xs">
        <Split>
          <Text variant="note">Review score</Text>
          <Rating aria-label="Review score" value={rating} max={5} step={0.5} onValueChange={setRating} />
        </Split>
        <Progress aria-label="Review score" value={rating} max={5} inline showValue className="w-full" />
      </Column>
    </Column>
  )
}

export default function MotionKitDemo({ enabled, count }: { enabled: boolean; count: number }) {
  const [scrambleTick, setScrambleTick] = React.useState(0)
  const [toolbarOpen, setToolbarOpen] = React.useState(false)
  const [loop, setLoop] = React.useState(false)
  return (
    <Column gap="md">
      <WorkspacePreview />
      <Separator decorative />
      <Split>
        <Text variant="note">@acaprino/sigrid/motion</Text>
        <Switch bouncy checked={loop} disabled={!enabled} onCheckedChange={setLoop}>Loop effects</Switch>
      </Split>
      <Cluster gap="md" wrap align="center">
        <TextShimmer animated={enabled && loop} className="text-sm font-medium">Shimmer</TextShimmer>
        <TextLoop animated={enabled && loop} className="min-w-28 text-sm font-medium text-ink">
          <span>All 33 primitives</span>
          <span>Zero extra deps</span>
          <span>Sigrid tokens</span>
        </TextLoop>
        <Button size="sm" variant="outline" className="w-28" onAction={() => setScrambleTick((n) => n + 1)}>
          <TextScramble key={scrambleTick} as="span" className="font-mono text-xs" trigger={scrambleTick > 0} animated={enabled} onScrambleComplete={() => setScrambleTick(0)}>Decode label</TextScramble>
        </Button>
      </Cluster>
      <Cluster gap="md" wrap align="center">
        <Tilt animated={enabled}>
          <div className="relative overflow-hidden rounded-lg border border-line bg-paper p-3">
            <Spotlight animated={enabled} size={140} />
            <BorderTrail animated={enabled && loop} size={44} />
            <Column gap="xs">
              <Text variant="strong">Tilt + Spotlight + BorderTrail</Text>
              <Text variant="note">
                <SlidingNumber value={count} animated={enabled} /> total views
              </Text>
            </Column>
          </div>
        </Tilt>
        <div className="relative rounded-lg p-px">
          <GlowEffect animated={enabled && loop} mode="breathe" blur="soft" className="opacity-40" />
          <div className="relative rounded-lg bg-paper px-3 py-2 text-xs font-medium text-ink">Token GlowEffect</div>
        </div>
        <MorphingPopover animated={enabled}>
          <MorphingPopoverTrigger>MorphingPopover</MorphingPopoverTrigger>
          <MorphingPopoverContent className="w-48">
            <Text variant="note">Shared-layout morph governed by Sigrid settings.</Text>
          </MorphingPopoverContent>
        </MorphingPopover>
        <ToolbarDynamic
          animated={enabled}
          open={toolbarOpen}
          onOpenChange={setToolbarOpen}
          collapsed={
            <Cluster gap="xs">
              <Button size="icon-sm" variant="ghost" aria-label="Open search" onClick={() => setToolbarOpen(true)}>
                <Icon name="search" className="size-4" />
              </Button>
            </Cluster>
          }
          expanded={
            <Cluster gap="xs">
              <Button size="icon-sm" variant="ghost" aria-label="Close search" onClick={() => setToolbarOpen(false)}>
                <Icon name="back" className="size-4" />
              </Button>
              <Text variant="note">Dynamic width toolbar</Text>
            </Cluster>
          }
        />
      </Cluster>
      <MotionDock animated={enabled} aria-label="Sample dock" panelHeight={52} magnification={60}>
        {([['home', 'Home'], ['search', 'Search'], ['folder', 'Files'], ['settings', 'Settings']] as const).map(([icon, label]) => (
          <MotionDockItem key={icon} aria-label={label}>
            <MotionDockLabel>{label}</MotionDockLabel>
            <MotionDockIcon><Icon name={icon} className="size-4" /></MotionDockIcon>
          </MotionDockItem>
        ))}
      </MotionDock>
    </Column>
  )
}
