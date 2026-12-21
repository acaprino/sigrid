// 100% Sigrid-native interactive Mobile (390px) & Desktop AppShell stage for UX flow studies.
import * as React from 'react'
import {
  InteractionProvider,
  InteractionSound,
  MotionProvider,
  PortalContainerProvider,
  createInteractionBridge,
  presetEase,
  themePresetById,
  useInteractionBridge,
} from '../src/index'
import { Badge, Button, Cluster, Column, Count, Icon, Progress, ScrollArea, Separator, Text } from '../src/primitives'
import { DescriptionList, Steps, Toasts, type ToastItem } from '../src/components'
import {
  AppShell,
  Inspector,
  NavItem,
  PageHead,
  Sidebar,
  SidebarGroup,
  TitleBar,
  Toolbar,
  ToolbarBrand,
  ToolbarSpacer,
} from '../src/layout'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { PreviewIcons } from './preview-icons'
import { Clock, HomeIndicator } from './hosts'
import { CATEGORY_ICONS, THEME_LABELS, applyFlowLook, navPlacesFor, type FlowLook } from './flow-look'
import { decisionTrail, type Specimen, type StudyInput } from './flow-responses'
import { InteractiveScreenBody, stepLawFor } from './flow-screen-body'
import { FlowPreviewThumbnail } from './flow-thumbnail'
import type { FlowStudy } from './flow-studies'

export { FlowPreviewThumbnail, stepLawFor }
const Scenario = React.lazy(() => import('./scenarios/stage'))

const WINDOW_HEIGHT = { '--app-height': '100%' } as React.CSSProperties

/** Appends a toast without evicting active Undo toasts when plain info notices fire. */
function pushToast(list: ToastItem[], next: ToastItem): ToastItem[] {
  const withoutSame = list.filter(n => n.id !== next.id)
  if (withoutSame.length < 2) return [...withoutSame, next]
  if (next.undo) return [...withoutSame.slice(-1), next]
  let activeUndo: ToastItem | undefined
  for (let i = withoutSame.length - 1; i >= 0; i -= 1) {
    if (withoutSame[i]?.undo) {
      activeUndo = withoutSame[i]
      break
    }
  }
  return activeUndo ? [activeUndo, next] : [...withoutSame.slice(-1), next]
}

type StageProps = {
  flow: FlowStudy
  index: number
  plates?: Specimen[] | undefined
  flowCommitted: boolean
  look: FlowLook
  device: 'phone' | 'desktop'
  headingId?: string | undefined
  task: string
  setTask: (value: string) => void
  position: number
  setPosition: (value: number) => void
  onInput: (input: StudyInput) => void
  onSelectStep: (stepIndex: number) => void
  onAdvance: () => void
  onBack: () => void
  animated: boolean
  soundEnabled: boolean
  /** Fill a page of its own (a Canvas preview) in place of the gallery's fixed stage. */
  fill?: boolean
}

function StageInner({
  flow,
  index,
  plates,
  flowCommitted,
  look,
  device,
  headingId,
  task,
  setTask,
  position,
  setPosition,
  onInput,
  onSelectStep,
  onAdvance,
  onBack,
  animated,
  soundEnabled,
}: StageProps) {
  const bridge = useInteractionBridge()
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const nextToastId = React.useRef(0)

  const dismiss = React.useCallback((toastId: string) => {
    setNotices(list => list.filter(n => n.id !== toastId))
  }, [])

  const { clear: clearUndo } = useInteractionUndo({
    onOffer: (entry) => setNotices(list => pushToast(list, { id: entry.id, text: entry.label, undo: { hint: entry.hint, onClick: entry.undo } })),
    onConsumed: (entry) => dismiss(entry.id),
    onFailed: ({ id, label, undo }) => setNotices(list => pushToast(list, { id, kind: 'error', text: `Could not undo “${label}”.`, undo: { label: 'Retry', onClick: undo } })),
  })

  // A revised response supersedes the confirmation and its Undo notice.
  React.useLayoutEffect(() => {
    if (flow.templates && !flowCommitted) clearUndo()
  }, [flow.templates, flowCommitted, clearUndo])

  const notify = React.useCallback((text: string) => {
    nextToastId.current += 1
    setNotices(list => pushToast(list, { id: `notice-${nextToastId.current}`, text }))
  }, [])

  const emitUndoableCommit = React.useCallback(
    (label: string, revert: () => void) => {
      if (bridge) {
        bridge.emit({
          kind: 'commit',
          source: 'pointer',
          tone: 'commit',
          label,
          undo: { label, run: revert },
        })
        return
      }
      nextToastId.current += 1
      setNotices(list => pushToast(list, { id: `commit-${nextToastId.current}`, text: label, undo: { label: 'Undo', onClick: revert } }))
    },
    [bridge],
  )

  const places = React.useMemo(
    () => navPlacesFor(flow.category ?? '').slice(0, flow.screens.length),
    [flow.category, flow.screens.length],
  )
  const trail = React.useMemo(() => (plates ? decisionTrail(plates, index) : []), [plates, index])

  const screen = flow.screens[index] ?? flow.screens[0]
  if (!screen) return null

  const plate = screen.layout === 'note' ? undefined : plates?.[index] ?? screen.specimen
  const isFinal = index === flow.screens.length - 1
  const stepCommitted = isFinal && flowCommitted
  const isPermission = plate?.kind === 'permission'
  const permissionDecided = isPermission && plate.input.allowed !== undefined
  const law = stepLawFor(screen)
  const categoryIcon = CATEGORY_ICONS[flow.category ?? ''] ?? 'layers'

  const basePrimaryLabel =
    plate?.cta ??
    screen.action ??
    (isFinal ? `Finish ${flow.reference} flow` : 'Continue')
  const primaryLabel = isPermission
    ? permissionDecided
      ? 'Continue'
      : 'Allow & continue'
    : basePrimaryLabel

  const isCaptureDisabled = screen.layout === 'capture' && !task.trim()
  const isPrimaryDisabled = isCaptureDisabled || stepCommitted
  const progressPct = Math.round(((index + 1) / Math.max(1, flow.screens.length)) * 100)

  const handlePrimaryAction = () => {
    if (isPermission && !permissionDecided) {
      onInput({ allowed: true })
    }
    if (!isFinal) {
      onAdvance()
      return
    }
    if (stepCommitted) return
    onInput({ committed: true })
  }

  const primaryButton = (
    <Button
      disabled={isPrimaryDisabled}
      className={device === 'phone' ? 'h-auto min-h-11 w-full py-2 whitespace-normal wrap-anywhere' : 'h-auto min-h-(--control-md) w-64 max-w-full py-2 whitespace-normal wrap-anywhere'}
      cue={isFinal ? 'flow-done' : undefined}
      undo={
        isFinal
          ? {
              label: `${basePrimaryLabel} — done`,
              run: () => onInput({ committed: false }),
            }
          : undefined
      }
      onAction={handlePrimaryAction}
    >
      {stepCommitted ? 'Completed' : primaryLabel}
      <Icon name={stepCommitted ? 'check' : 'moveRight'} />
    </Button>
  )

  const secondaryAction =
    plate?.secondaryCta && !isPermission ? (
      <Button
        variant="ghost"
        size="sm"
        className="h-auto min-h-9 max-w-full py-1 whitespace-normal wrap-anywhere"
        onAction={() => {
          if (plate.secondaryPick !== undefined) onInput({ picked: plate.secondaryPick })
          notify(`Chose “${plate.secondaryCta}”`)
          if (!isFinal) onAdvance()
        }}
      >
        {plate.secondaryCta}
      </Button>
    ) : null

  const screenBody = (
    <InteractiveScreenBody
      flow={flow}
      index={index}
      plate={plate}
      headingId={headingId}
      headingLevel={device === 'desktop' ? 2 : 3}
      task={task}
      setTask={setTask}
      position={position}
      setPosition={setPosition}
      onInput={onInput}
      onAdvance={onAdvance}
      onCommit={emitUndoableCommit}
      onNotify={notify}
      committed={stepCommitted}
      animated={animated}
    />
  )

  return (
    <>
      <InteractionSound enabled={soundEnabled} volume={0.65} pack={look.soundPack} />
      {device === 'phone' ? (
        <div className="flex h-full flex-col bg-paper text-ink">
          <Clock />
          <div style={WINDOW_HEIGHT} className="relative min-h-0 flex-1">
            <AppShell
              contentLabel={`${flow.reference} mobile preview`}
              titleBar={
                <PageHead
                  level={2}
                  title={flow.reference}
                  description={`Step ${index + 1} of ${flow.screens.length}`}
                  start={
                    index > 0 ? (
                      <Button size="icon-sm" variant="ghost" aria-label="Previous step" onAction={onBack}>
                        <Icon name="back" />
                      </Button>
                    ) : (
                      <Icon name={categoryIcon} className="size-4 text-accent" />
                    )
                  }
                  end={flowCommitted ? <Count cue="flow-done" value={1} /> : <Badge variant="secondary">{THEME_LABELS[look.theme]}</Badge>}
                >
                  <Progress value={progressPct} countdown valueText={`Step ${index + 1} of ${flow.screens.length}`} aria-label="Flow progress" size="sm" />
                </PageHead>
              }
              footer={
                <div className="grid w-full min-w-0 grid-cols-1 items-center gap-2 border-t border-line bg-paper px-4 py-3">
                  {secondaryAction ?? (index > 0 ? (
                    <Button size="sm" variant="ghost" className="min-h-9" onAction={onBack}>
                      <Icon name="moveLeft" />
                      Back
                    </Button>
                  ) : (
                    <div className="flex min-h-9 items-center justify-center"><Text variant="caption">{index + 1}/{flow.screens.length}</Text></div>
                  ))}
                  {primaryButton}
                </div>
              }
            >
              <ScrollArea aria-label={`${flow.reference} screen`} pad="md">
                {screenBody}
              </ScrollArea>
            </AppShell>
            <div className="pointer-events-none absolute inset-x-3 bottom-16 z-50">
              <Toasts items={notices} inline max={2} durationMs={5000} onDismiss={dismiss} animated={animated} />
            </div>
          </div>
          <HomeIndicator />
        </div>
      ) : (
        <div style={WINDOW_HEIGHT} className="relative h-full bg-paper text-ink">
          <AppShell
            contentLabel={`${flow.reference} desktop preview`}
            frame="line"
            titleBar={
              <TitleBar>
                <Toolbar aria-label={`${flow.reference} toolbar`}>
                  <ToolbarBrand name={flow.reference} mark={<Icon name={categoryIcon} />} page={screen.title} />
                  <ToolbarSpacer />
                  <Badge variant="secondary">{THEME_LABELS[look.theme]}</Badge>
                  {flowCommitted ? <Count cue="flow-done" value={1} /> : null}
                </Toolbar>
              </TitleBar>
            }
            sidebar={
              <Sidebar aria-label={`${flow.reference} navigation`} defaultWidth={196}>
                <SidebarGroup label={flow.category ?? 'Workspace'}>
                  {places.map((place, i) => (
                    <NavItem
                      key={place.id}
                      icon={<Icon name={place.icon} />}
                      current={index === i}
                      onClick={() => onSelectStep(i)}
                    >
                      {place.label}
                    </NavItem>
                  ))}
                </SidebarGroup>
              </Sidebar>
            }
            inspector={
              <Inspector title="Flow reference" open defaultWidth={256} animated={animated}>
                <Column gap="md">
                  <Column gap="xs">
                    <Text variant="strong">Active principle</Text>
                    <div><Badge tone="spot">{law.law}</Badge></div>
                    <Text variant="caption">{law.detail}</Text>
                  </Column>
                  <Separator decorative />
                  <Column gap="xs">
                    <Text variant="strong">Carried decisions</Text>
                    {trail.length > 0 ? (
                      <DescriptionList
                        values="end"
                        items={trail.map(entry => ({ name: entry.title, value: entry.summary }))}
                      />
                    ) : (
                      <Text variant="caption">Interact with this screen to carry choices forward.</Text>
                    )}
                  </Column>
                </Column>
              </Inspector>
            }
            footer={
              <div className="flex w-full flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-6 py-3">
                <Cluster gap="xs">
                  {index > 0 ? (
                    <Button size="sm" variant="ghost" edge="start" onAction={onBack}>
                      <Icon name="moveLeft" />
                      Back
                    </Button>
                  ) : (
                    <Text variant="caption">Step {index + 1} of {flow.screens.length}</Text>
                  )}
                  {secondaryAction}
                </Cluster>
                {primaryButton}
              </div>
            }
          >
            <ScrollArea aria-label={`${flow.reference} workspace`} pad="lg">
              <Column gap="lg" width="prose">
                <Steps
                  aria-label="Flow steps"
                  orientation="horizontal"
                  current={index}
                  onStepSelect={onSelectStep}
                  steps={flow.screens.map(s => ({ label: s.title }))}
                />
                {screenBody}
              </Column>
            </ScrollArea>
          </AppShell>
          <div className="pointer-events-none absolute end-4 bottom-4 z-50 w-full max-w-80">
            <Toasts items={notices} inline max={2} durationMs={5000} onDismiss={dismiss} animated={animated} />
          </div>
        </div>
      )}
    </>
  )
}

export function FlowStage(props: StageProps) {
  const { look, device, animated, fill } = props
  const hostRef = React.useRef<HTMLDivElement>(null)
  const [layer, setLayer] = React.useState<HTMLDivElement | null>(null)
  const [bridge] = React.useState(() => createInteractionBridge())
  const isPhone = device === 'phone'

  React.useLayoutEffect(() => {
    const el = hostRef.current
    if (!el) return
    applyFlowLook(el, look, isPhone)
  }, [look, isPhone])

  const preset = themePresetById(look.theme)
  const iconPack = preset.iconPack

  return (
    <div
      ref={hostRef}
      data-flow-stage={device}
      data-device={device}
      data-touch-text={isPhone ? '' : undefined}
      style={{ height: fill ? '100dvh' : isPhone ? '650px' : '620px' }}
      className={
        fill
          ? 'relative w-full overflow-hidden bg-paper text-ink'
          : isPhone
          ? 'relative mx-auto w-full max-w-[24.5rem] overflow-hidden rounded-lg border border-line bg-paper text-ink shadow-md'
          : 'relative w-full overflow-hidden rounded-lg border border-line bg-paper text-ink shadow-md'
      }
    >
      <InteractionProvider bridge={bridge}>
        <MotionProvider animated={animated} ease={presetEase(look.motion)} settings={{ preset: look.motion }}>
          <CommandsProvider palette={false} keysIn="[data-flow-stage]">
            <PreviewIcons id={iconPack}>
              <PortalContainerProvider container={layer}>
                {props.flow.exercise ? (
                  <React.Suspense fallback={<Text role="status">Loading scenario…</Text>}>
                    <Scenario exercise={props.flow.exercise} />
                  </React.Suspense>
                ) : <StageInner {...props} />}
              </PortalContainerProvider>
              <div
                ref={setLayer}
                data-host-layer=""
                className="pointer-events-none absolute inset-0 z-40 transform-gpu *:pointer-events-auto"
              />
            </PreviewIcons>
          </CommandsProvider>
        </MotionProvider>
      </InteractionProvider>
    </div>
  )
}
