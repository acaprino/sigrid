// The UX flows and scenarios of the gallery in Canvas frames: one frame per step, each starting on its own step.
// Answers stay in the frame's memory; the gallery's saved choices are neither read nor written.
import * as React from 'react'
import { THEME_PRESET_IDS, isThemePresetId } from '../../src/index'
import { FlowStage } from '../flow-stage'
import { studies, type FlowStudy } from '../flow-studies'
import { resolvePlates, reviseInputs, type StudyInput } from '../flow-responses'
import { useViewport } from './viewport'
import type { LoadedSource, PreviewProps, SourceEntry } from './sources'

function FlowPreview({ flow, screen, theme, scheme }: PreviewProps & { flow: FlowStudy }) {
  const last = flow.screens.length - 1
  const [index, setIndex] = React.useState(() => Math.min(last, Math.max(0, Number(screen) - 1 || 0)))
  const [inputs, setInputs] = React.useState<Record<number, StudyInput>>({})
  const [task, setTask] = React.useState('Sketch tomorrow’s route')
  const [position, setPosition] = React.useState(12)
  const { width } = useViewport()
  const plates = React.useMemo(() => flow.templates && resolvePlates(flow.templates, inputs), [flow, inputs])
  const resolved = React.useMemo(() => plates ? {
    ...flow,
    screens: flow.screens.map((step, i) => ({
      ...step, title: plates[i]?.title ?? step.title, detail: plates[i]?.subtitle ?? step.detail, action: plates[i]?.cta ?? step.action,
    })),
  } : flow, [flow, plates])
  const look = React.useMemo(() => ({
    ...flow.look, ...(isThemePresetId(theme) ? { theme, design: undefined } : {}), scheme,
  }), [flow, theme, scheme])
  return (
    <FlowStage
      fill flow={resolved} index={index} plates={plates} look={look} device={width >= 600 ? 'desktop' : 'phone'}
      flowCommitted={Boolean(inputs[last]?.committed)}
      task={task} setTask={setTask} position={position} setPosition={setPosition}
      onInput={input => setInputs(current => reviseInputs(current, index, input, flow.templates))}
      onSelectStep={setIndex} onAdvance={() => setIndex(i => Math.min(last, i + 1))} onBack={() => setIndex(i => Math.max(0, i - 1))}
      animated soundEnabled={false}
    />
  )
}

export function flowSource(id: string): LoadedSource | null {
  const flow = studies.find(item => item.id === id)
  if (!flow) return null
  return {
    ref: {
      kind: 'flow', id: 'flow:' + flow.id, name: flow.exercise ? flow.title : `${flow.reference} · ${flow.title}`,
      file: flow.exercise ? 'showcase/scenarios/catalog.ts' : 'showcase/flow-studies.ts',
    },
    // Step titles repeat across flows and can repeat inside one: a step's name has its number, after
    // the title, since a frame's own number comes before it.
    screens: flow.screens.map((step, i) => ({ id: String(i + 1), name: `${step.title} (step ${i + 1})` })),
    device: flow.platform === 'desktop' ? 'desktop' : 'phone',
    theme: flow.look.theme,
    themes: THEME_PRESET_IDS,
    scheme: flow.look.scheme,
    Preview: props => <FlowPreview {...props} flow={flow} />,
  }
}

export function flowEntries(): SourceEntry[] {
  return studies.map(flow => ({
    value: 'flow:' + flow.id,
    label: flow.exercise ? flow.title : `${flow.reference} · ${flow.title}`,
    detail: `${flow.exercise ? 'Scenario' : 'UX flow'} · ${flow.screens.length} ${flow.screens.length === 1 ? 'screen' : 'screens'}`,
  }))
}
