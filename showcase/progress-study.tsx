// One transfer, three ways to present it with Sigrid's existing primitives.
import './showcase.css'
import { useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { applyTheme, InteractionSound, MotionProvider, namedTheme, type ThemeScheme } from '../src'
import { useLocalSoundSamples } from './local-sound-samples'
import { CommandsProvider, useKeptSound } from '../src/assemblies'
import { AppShell } from '../src/layout'
import {
  Badge, Button, Card, Cluster, Column, Heading, Icon, Progress, ProgressRing, ProgressSegments,
  Split, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Text,
} from '../src/primitives'

const STUDIES = [
  { id: 'console', label: 'Console', note: 'Read the file and its progress at a glance.' },
  { id: 'instrument', label: 'Instrument', note: 'Make the percentage the focal point and keep the file details alongside it.' },
  { id: 'telemetry', label: 'Telemetry', note: 'Read progress as blocks in transit, with the source and destination on the same panel.' },
] as const
type Study = (typeof STUDIES)[number]['id']

const START = 40
const TOTAL_MB = 212
const BLOCKS = 20
const THEME = { ...namedTheme({ id: 'relay', label: 'Relay', accent: 'blue', ground: 'slate' }), shape: 'sharp' } as const
const METER_WELL = 'rounded-md bg-paper-2 p-4 inset-ring inset-ring-line/60 inset-shadow-sm inset-shadow-drop/30'
const BAR_SHAPE = '[&_[data-slot=progress-track]]:rounded-md [&_[data-slot=progress-range]]:rounded-md'
const SEGMENT_SHAPE = '[&_[data-slot=progress-segment]]:rounded-md'

function FileHeading() {
  return <Heading level={2} size="card" icon={<Icon name="file" />}>Site survey.mov</Heading>
}

function TransferReadout({ study, percent }: { study: Study; percent: number }) {
  const sent = Math.round(TOTAL_MB * percent / 100)
  const status = percent < 100 ? <Badge variant="secondary">In transit</Badge> : null

  if (study === 'instrument') {
    return (
      <div className="grid min-w-0 items-center gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={`grid min-h-32 place-items-center ${METER_WELL}`}>
          <ProgressRing aria-label="Transfer progress" value={percent} className="scale-125">
            <Text mono variant="strong">{percent}%</Text>
          </ProgressRing>
        </div>
        <Column gap="sm" align="start">
          <FileHeading />
          <Text mono>{sent} / {TOTAL_MB} MB</Text>
          {status}
        </Column>
      </div>
    )
  }

  if (study === 'telemetry') {
    const blocks = percent / (100 / BLOCKS)
    return (
      <Column gap="lg">
        <Split>
          <FileHeading />
          {status}
        </Split>
        <div className={METER_WELL}>
          <Column gap="md">
            <Split>
              <span aria-hidden="true" className="text-2xl font-semibold leading-none tabular-nums">{percent}%</span>
              <Column gap="xs" align="end">
                <Text mono variant="strong">{sent} / {TOTAL_MB} MB</Text>
                <Text variant="caption">{blocks} of {BLOCKS} blocks</Text>
              </Column>
            </Split>
            <ProgressSegments aria-label="Transfer progress" size="sm" value={blocks} max={BLOCKS} valueText={`${percent}% transferred`} className={SEGMENT_SHAPE} />
            <div aria-hidden="true" className="flex justify-between font-mono text-2xs tabular-nums text-ink-mute">
              <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
            </div>
          </Column>
        </div>
        <dl className="grid grid-cols-2 gap-4">
          <div className="flex flex-col gap-1">
            <dt><Text variant="caption">Source</Text></dt>
            <dd><Text variant="strong">Field capture</Text></dd>
          </div>
          <div className="flex flex-col gap-1 border-s border-line ps-4">
            <dt><Text variant="caption">Destination</Text></dt>
            <dd><Text variant="strong">Workspace</Text></dd>
          </div>
        </dl>
      </Column>
    )
  }

  return (
    <Column gap="lg">
      <Split>
        <Column gap="xs">
          <FileHeading />
          <Text variant="note">Uploading to workspace</Text>
        </Column>
        <span aria-hidden="true" className="text-2xl font-semibold tabular-nums">{percent}%</span>
      </Split>
      <div className={METER_WELL}>
        <Column gap="sm">
          <Progress aria-label="Transfer progress" value={percent} className={BAR_SHAPE} />
          <Split>
            <Text mono>{sent} / {TOTAL_MB} MB</Text>
            {status}
          </Split>
        </Column>
      </div>
    </Column>
  )
}

function StudyPage() {
  const query = new URLSearchParams(location.search)
  const [study, setStudy] = useState<Study>(() => STUDIES.find(({ id }) => id === query.get('layout'))?.id ?? 'telemetry')
  const [scheme, setScheme] = useState<ThemeScheme>(() => query.get('scheme') === 'light' ? 'light' : 'dark')
  const [percent, setPercent] = useState(START)
  const [sound, setSound] = useKeptSound('sigrid.showcase.progress-study.sound')
  const samples = useLocalSoundSamples()
  const complete = percent === 100

  useLayoutEffect(() => {
    applyTheme(document.documentElement, { theme: THEME, scheme })
    const address = new URL(location.href)
    address.searchParams.set('layout', study)
    address.searchParams.set('scheme', scheme)
    history.replaceState(history.state, '', address)
  }, [study, scheme])

  return (
    <AppShell contentLabel="Progress study">
      <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-8 sm:py-12">
        <Column gap="xl">
          <Split>
            <Button asChild size="sm" variant="ghost">
              <a href="./?view=primitives#progress"><Icon name="back" className="rtl:rotate-180" /> Sigrid</a>
            </Button>
            <Cluster wrap={false} gap="md">
              <Switch checked={sound.enabled} onCheckedChange={(enabled) => setSound({ enabled })}>Sound</Switch>
              <Button
                size="icon"
                variant="ghost"
                aria-label={scheme === 'dark' ? 'Use light theme' : 'Use dark theme'}
                onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}
              >
                <Icon name={scheme === 'dark' ? 'sun' : 'moon'} />
              </Button>
            </Cluster>
          </Split>
          <Heading size="page">Progress study</Heading>
          <Tabs value={study} onValueChange={setStudy} animated={false}>
            <Split>
              <TabsList aria-label="Transfer layout">
                {STUDIES.map(({ id, label }) => <TabsTrigger key={id} value={id}>{label}</TabsTrigger>)}
              </TabsList>
              <Cluster justify="end" gap="md">
                <Button variant="ghost" disabled={percent === START} onAction={() => setPercent(START)}>Reset</Button>
                <Button disabled={complete} onAction={() => setPercent((current) => Math.min(current + 15, 100))}>
                  Advance transfer
                </Button>
              </Cluster>
            </Split>
            {STUDIES.map(({ id, note }) => (
              <TabsContent key={id} value={id}>
                <Column gap="lg">
                  <Text as="p" variant="soft">{note}</Text>
                  <Card pad="lg" gap="lg">
                    <TransferReadout study={id} percent={percent} />
                  </Card>
                </Column>
              </TabsContent>
            ))}
          </Tabs>
          <InteractionSound {...sound} samples={samples} />
        </Column>
      </div>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <MotionProvider animated>
    <CommandsProvider palette={false}>
      <StudyPage />
    </CommandsProvider>
  </MotionProvider>,
)
