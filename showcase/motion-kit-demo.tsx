// Lazy-loaded showcase preview of `@acaprino/sigrid/motion` so the main showcase bundle stays free of static `motion` imports.
import * as React from 'react'
import { Button, Cluster, Column, Icon, Text } from '../src/primitives'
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
} from '../src/motion'

export default function MotionKitDemo({ enabled, count }: { enabled: boolean; count: number }) {
  const [scrambleTick, setScrambleTick] = React.useState(0)
  const [toolbarOpen, setToolbarOpen] = React.useState(false)
  return (
    <Column gap="md">
      <Cluster gap="md" wrap align="center">
        <TextShimmer animated={enabled} className="text-sm font-medium">Generating summary…</TextShimmer>
        <TextLoop animated={enabled} className="text-sm font-medium text-ink">
          <span>All 33 primitives</span>
          <span>Zero extra deps</span>
          <span>Sigrid tokens</span>
        </TextLoop>
        <Button size="sm" variant="outline" onClick={() => setScrambleTick((n) => n + 1)}>
          <TextScramble key={scrambleTick} as="span" animated={enabled}>Decode label</TextScramble>
        </Button>
      </Cluster>
      <Cluster gap="md" wrap align="center">
        <Tilt animated={enabled}>
          <div className="relative overflow-hidden rounded-lg border border-line bg-paper p-3">
            <Spotlight animated={enabled} size={140} />
            <BorderTrail animated={enabled} size={44} />
            <Column gap="xs">
              <Text variant="strong">Tilt + Spotlight + BorderTrail</Text>
              <Text variant="note">
                <SlidingNumber value={count} animated={enabled} /> live units
              </Text>
            </Column>
          </div>
        </Tilt>
        <div className="relative rounded-lg p-px">
          <GlowEffect animated={enabled} mode="breathe" blur="soft" />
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
