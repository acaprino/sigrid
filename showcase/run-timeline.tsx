// Showcase of `RunTimeline`: the steps of a release on a time scale, at work and finished.
import { RunTimeline, type RunTimelineStep } from '../src/assemblies'
import { Icon } from '../src/primitives'
import { Code, Row, Section } from './parts'

const s = (seconds: number) => seconds * 1000

const CHECKED: readonly RunTimelineStep[] = [
  { id: 'checkout', name: 'Checkout', icon: <Icon name="folder" className="size-4" />, status: 'done', start: 0, end: s(6), detail: 'main at 4f2c91a' },
  { id: 'install', name: 'Install', icon: <Icon name="package" className="size-4" />, status: 'skipped', statusLabel: 'From cache', detail: '716 packages' },
  {
    id: 'build', name: 'Build', icon: <Icon name="code" className="size-4" />, status: 'done', start: s(6), end: s(148),
    children: [
      { id: 'build-web', name: 'web', status: 'done', start: s(6), end: s(88), facts: [{ name: 'Bundle', value: '412 kB' }] },
      { id: 'build-api', name: 'api', status: 'done', start: s(88), end: s(131) },
      { id: 'build-worker', name: 'worker', status: 'done', start: s(131), end: s(148) },
    ],
  },
]

const AT_WORK: readonly RunTimelineStep[] = [
  ...CHECKED,
  {
    id: 'test', name: 'Test', icon: <Icon name="terminal" className="size-4" />, status: 'running', start: s(148),
    children: [
      { id: 'test-unit', name: 'unit', status: 'done', start: s(148), end: s(201), detail: '1,284 tests' },
      { id: 'test-browser', name: 'browser', status: 'running', start: s(201), detail: 'Shard 3 of 4' },
      { id: 'test-contract', name: 'contract', status: 'pending' },
    ],
  },
  { id: 'package', name: 'Package', status: 'pending' },
  { id: 'publish', name: 'Publish', status: 'pending' },
]

const FINISHED: readonly RunTimelineStep[] = [
  ...CHECKED,
  {
    id: 'test', name: 'Test', icon: <Icon name="terminal" className="size-4" />, status: 'done', start: s(148), end: s(659),
    children: [
      { id: 'test-unit', name: 'unit', status: 'done', start: s(148), end: s(201), detail: '1,284 tests' },
      { id: 'test-browser', name: 'browser', status: 'done', start: s(201), end: s(604), detail: '4 shards' },
      {
        id: 'test-contract', name: 'contract', status: 'failed', start: s(604), end: s(659),
        error: 'orders-api answered 502 to 3 of 40 requests. The release went on: the check is advisory.',
      },
    ],
  },
  { id: 'package', name: 'Package', status: 'done', start: s(659), end: s(702), detail: '3 images' },
  { id: 'publish', name: 'Publish', status: 'done', start: s(702), end: s(731), detail: 'v4.12.0' },
]

export function RunTimelineShowcase({ animated }: { animated: boolean }) {
  return (
    <Section
      id="run-timeline"
      title="RunTimeline"
      note={
        <>
          The steps of a run on a time scale, imported from <Code>@acaprino/sigrid/assemblies</Code>: one lane per step,
          a line from each step to the next, the present with what is still to do outlined after it, and the full tint
          on the steps the time went to. A step opens into its parts and a span without parts opens its details. The
          scale fits the width, so a phone reads the same run without scrolling sideways. For nested or overlapping
          calls with costs and tokens use <Code>TraceWaterfall</Code>.
        </>
      }
    >
      <Row label="A run at work (open a step, or press Enter on a row)">
        <div className="w-full">
          <RunTimeline title="Release" subtitle="storefront · v4.12.0" steps={AT_WORK} now={s(412)} animated={animated} />
        </div>
      </Row>
      <Row label="The same run finished, with a part that failed">
        <div className="w-full">
          <RunTimeline title="Release" subtitle="storefront · v4.12.0" steps={FINISHED} defaultExpanded={['test']} animated={animated} />
        </div>
      </Row>
    </Section>
  )
}
