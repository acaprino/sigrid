// A task passed from agent to agent like a relay: agents arranged in sequence with each agent's active or up-next
// task, and handoff cards sitting between consecutive agents showing what transferred along, what got left behind
// (expandable to see why, with «Add back» when `onRestore` is supplied) and an optional copyable resume command.
// Supports both pointer drag-and-drop and full keyboard / tap-to-assign forward-only transfers (`onAssign`), adapts
// via container queries (icon-only status below 760px, single-column vertical relay below 620px), and uses Sigrid's
// own tokens, icons across all packs, `CopyButton`, `Button`, `Badge`, `Dot`, forced-colors borders and EN/IT words.
'use client'

import * as React from 'react'
import { CopyButton } from '../components/copy-button'
import { Icon, type IconName } from '../icons'
import {
  canAssignForward,
  handoffsForColumn,
  previewHandoffItems,
  resolveAgentTask,
  type HandoffItemKind,
  type HandoffTaskStatus,
} from '../internal/agent-handoff-model'
import { useMotionAllowed } from '../internal/motion'
import { EASE_COLOURS, EASE_OPACITY } from '../lib/ease'
import { FOCUS_RING } from '../lib/focus'
import { cn } from '../lib/utils'
import { FOCUS_TARGET } from '../internal/focus-target'
import { Badge } from '../primitives/badge'
import { Button } from '../primitives/button'
import { Tooltip } from '../primitives/tooltip'
import { Dot } from '../primitives/dot'
import { useWords } from '../words'

export type { HandoffItemKind, HandoffTaskStatus }

/** One agent in the relay sequence. */
export type HandoffAgent = {
  readonly id: string
  readonly name: string
  readonly model?: string | undefined
  readonly avatar?: React.ReactNode
  readonly description?: string | undefined
}

/** One item included in (or dropped from) a handoff between two agents. */
export type HandoffItem = {
  readonly id: string
  readonly label: string
  /** Item kind determines its leading Sigrid icon (`file`, `source`, `fact`, `decision`, `note`, `subagent`). */
  readonly kind?: HandoffItemKind | undefined
  /** True when this item did not survive the handoff (rendered struck through; opens to show `why`). */
  readonly lost?: boolean | undefined
  /** Short explanation of why a lost item was left behind. */
  readonly why?: string | undefined
}

/** One transfer between `from` and `to` agents for a task. */
export type Handoff = {
  readonly id: string
  readonly from: string
  readonly to: string
  /** Task title matching a `HandoffTask.title` for logo and status context. */
  readonly task: string
  readonly items: readonly HandoffItem[]
  /** Optional shell or session command to resume work on the receiving agent (shown with `CopyButton`). */
  readonly command?: string | undefined
  /** Optional short summary note on the transfer. */
  readonly note?: string | undefined
}

/** A task moving through the agent relay. */
export type HandoffTask = {
  readonly id: string
  readonly title: string
  readonly logo?: React.ReactNode
  readonly status: HandoffTaskStatus
  /** Id of the agent currently holding this task. */
  readonly agent?: string | undefined
  readonly note?: string | undefined
}

export type AgentHandoffProps = {
  /** Agents in relay order (left to right in LTR, top to bottom on narrow screens). */
  agents: readonly HandoffAgent[]
  /** Completed handoffs grouped after their source agent, latest on top. */
  handoffs: readonly Handoff[]
  /** Tasks tracked across the relay; matched to agents by `agent` id and to handoffs by `title`. */
  tasks: readonly HandoffTask[]
  /** Called when a handoff card is dragged or assigned forward to a later agent. Never moves backwards. */
  onAssign?: ((task: HandoffTask, agent: HandoffAgent) => void) | undefined
  /** Called when «Add back» is clicked on a lost handoff item. */
  onRestore?: ((handoff: Handoff, item: HandoffItem) => void) | undefined
  /** Accessible region label. Absent: localized «Agent handoff» / «Passaggio tra agenti». */
  label?: string | undefined
  animated?: boolean | undefined
  className?: string | undefined
}

const KIND_ICON: Record<HandoffItemKind, IconName> = {
  file: 'fileText',
  source: 'globe',
  fact: 'info',
  decision: 'checkCircle',
  note: 'stickyNote',
  subagent: 'threads',
}

const PREVIEW_ITEMS = 3

type PickedTask = {
  readonly task: HandoffTask
  readonly fromIndex: number
  readonly sourceId: string
}

/** Multi-agent relay board showing agents, active tasks, transferred vs lost handoff items, and forward assignment. */
function AgentHandoff({
  agents,
  handoffs,
  tasks,
  onAssign,
  onRestore,
  label,
  animated,
  className,
}: AgentHandoffProps) {
  const words = useWords().agentHandoff
  const motionAllowed = useMotionAllowed(animated)

  const [expandedCards, setExpandedCards] = React.useState<Record<string, boolean>>({})
  const [expandedLost, setExpandedLost] = React.useState<Record<string, boolean>>({})
  const [pressedLost, setPressedLost] = React.useState<string | null>(null)
  const [picked, setPicked] = React.useState<PickedTask | null>(null)
  const [dragOverAgentId, setDragOverAgentId] = React.useState<string | null>(null)
  const [announcement, setAnnouncement] = React.useState('')
  const pickupRef = React.useRef<HTMLButtonElement>(null)

  const taskByTitle = React.useMemo(() => {
    const map = new Map<string, HandoffTask>()
    for (const task of tasks) map.set(task.title, task)
    return map
  }, [tasks])

  const agentIndexMap = React.useMemo(
    () => new Map<string, number>(agents.map((agent, idx) => [agent.id, idx])),
    [agents],
  )
  const pickedTask = picked ? tasks.find((task) => task.id === picked.task.id) : undefined
  const pickedFrom = pickedTask?.agent === undefined
    ? picked?.fromIndex ?? -1
    : agentIndexMap.get(pickedTask.agent) ?? -1

  const handleAssign = (task: HandoffTask, agent: HandoffAgent) => {
    setPicked(null)
    setDragOverAgentId(null)
    onAssign?.(task, agent)
    setAnnouncement(words.assigned(task.title, agent.name))
  }

  const handleRestore = (handoff: Handoff, item: HandoffItem) => {
    onRestore?.(handoff, item)
    setAnnouncement(words.restored(item.label))
  }

  const togglePickup = (task: HandoffTask, fromIndex: number, sourceId: string, trigger: HTMLButtonElement) => {
    if (!onAssign) return
    pickupRef.current = trigger
    setPicked((curr) => (curr && curr.sourceId === sourceId ? null : { task, fromIndex, sourceId }))
  }

  return (
    <section
      data-slot="agent-handoff"
      data-animated={motionAllowed ? '' : undefined}
      aria-label={label ?? words.label}
      onKeyDown={(event) => {
        if (!picked || event.key !== 'Escape' || event.defaultPrevented) return
        event.preventDefault()
        event.stopPropagation()
        pickupRef.current?.focus({ preventScroll: true })
        setPicked(null)
        setDragOverAgentId(null)
      }}
      className={cn('w-full min-w-0 text-ink', className)}
    >
      <div data-slot="agent-handoff-relay" className="min-w-0">
        {agents.map((agent, agentIdx) => {
          const nextAgent = agents[agentIdx + 1]
          const { task: currentTask, upNext } = resolveAgentTask(tasks, agent.id, agentIdx === 0)
          const columnHandoffs = nextAgent ? handoffsForColumn(handoffs, agent.id) : []

          const isDropEligible = pickedTask !== undefined && canAssignForward(pickedFrom, agentIdx)
          const isPassed = picked !== null && !isDropEligible
          const isDragOver = dragOverAgentId === agent.id && isDropEligible

          return (
            <React.Fragment key={agent.id}>
              {/* Agent column */}
              <div
                data-slot="agent-handoff-agent-col"
                onDragOver={(event) => {
                  if (!isDropEligible) return
                  event.preventDefault()
                  if (dragOverAgentId !== agent.id) setDragOverAgentId(agent.id)
                }}
                onDragLeave={() => {
                  if (dragOverAgentId === agent.id) setDragOverAgentId(null)
                }}
                onDrop={(event) => {
                  if (!isDropEligible || !pickedTask) return
                  event.preventDefault()
                  handleAssign(pickedTask, agent)
                }}
                className="flex min-w-0 flex-col gap-2"
              >
                <article
                  data-slot="agent-handoff-agent"
                  data-drop-eligible={isDropEligible ? '' : undefined}
                  data-drop-over={isDragOver ? '' : undefined}
                  data-passed={isPassed ? '' : undefined}
                  aria-label={agent.name}
                  tabIndex={-1}
                  className={cn(
                    'flex min-w-0 flex-col gap-3 rounded-lg bg-raised p-4 shadow-xs',
                    EASE_OPACITY,
                    FOCUS_TARGET,
                    isDropEligible && 'ring-2 ring-ring',
                    isDragOver && 'bg-accent-soft/40',
                    isPassed && 'opacity-60',
                  )}
                >
                  <header className="flex min-w-0 items-start gap-3">
                    <span
                      data-slot="agent-handoff-avatar"
                      aria-hidden="true"
                      className="inline-flex size-7 shrink-0 items-center justify-center rounded-md bg-ink/6 text-ink-soft"
                    >
                      {agent.avatar ?? <Icon name="ai" className="size-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h3 dir="auto" title={agent.name} className="m-0 truncate text-sm font-medium text-ink">
                        {agent.name}
                      </h3>
                      {agent.model ? (
                        <p dir="auto" title={agent.model} className="m-0 truncate text-2xs text-ink-mute">
                          {agent.model}
                        </p>
                      ) : null}
                    </div>
                  </header>

                  {agent.description ? (
                    <p dir="auto" className="m-0 text-xs text-ink-soft wrap-anywhere">
                      {agent.description}
                    </p>
                  ) : null}

                  {currentTask ? (
                    <div
                      data-slot="agent-handoff-task"
                      data-status={currentTask.status}
                      className="flex min-w-0 flex-col gap-1 border-t border-line pt-3"
                    >
                      {upNext ? (
                        <span className="text-2xs font-medium text-ink-mute">{words.upNext}</span>
                      ) : null}
                      <div className="flex min-w-0 items-center justify-between gap-2">
                        <span className="flex min-w-0 flex-1 items-center gap-2 text-xs font-medium text-ink">
                          {currentTask.logo ? (
                            <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
                              {currentTask.logo}
                            </span>
                          ) : null}
                          <span dir="auto" title={currentTask.title} className="min-w-0 truncate">
                            {currentTask.title}
                          </span>
                        </span>
                        <span
                          data-slot="agent-handoff-status"
                          className={cn(
                            'inline-flex max-w-1/2 shrink-0 items-center gap-1 text-2xs',
                            currentTask.status === 'done' && 'text-success',
                            currentTask.status === 'working' && 'text-spot-ink',
                            currentTask.status === 'warning' && 'text-warning',
                            currentTask.status === 'todo' && 'text-ink-mute',
                          )}
                        >
                          {currentTask.status === 'todo' ? <Icon name="clock" aria-hidden="true" className="size-3.5" /> : null}
                          {currentTask.status === 'working' ? <Dot tone="spot" /> : null}
                          {currentTask.status === 'done' ? <Icon name="checkCircle" aria-hidden="true" className="size-3.5" /> : null}
                          {currentTask.status === 'warning' ? <Icon name="alert" aria-hidden="true" className="size-3.5" /> : null}
                          <span data-slot="agent-handoff-status-text" className="min-w-0 wrap-anywhere">
                            {currentTask.note ?? words.status[currentTask.status]}
                          </span>
                        </span>
                      </div>
                    </div>
                  ) : null}

                  {isDropEligible && pickedTask ? (
                    <div className="border-t border-line pt-2">
                      <Button
                        data-slot="agent-handoff-drop-btn"
                        variant="outline"
                        size="xs"
                        animated={animated}
                        className="w-full"
                        onClick={(event) => {
                          event.currentTarget.closest('article')?.focus({ preventScroll: true })
                          handleAssign(pickedTask, agent)
                        }}
                      >
                        <Icon name="moveRight" className="rtl:-scale-x-100" />
                        {words.dropOn(agent.name)}
                      </Button>
                    </div>
                  ) : null}
                </article>
              </div>

              {/* Handoff column between agent[i] and agent[i+1] */}
              {nextAgent ? (
                <div
                  data-slot="agent-handoff-column"
                  aria-label={words.fromTo(agent.name, nextAgent.name)}
                  className="flex min-w-0 flex-col gap-2"
                >
                  <div data-slot="agent-handoff-connector" aria-hidden="true" className="flex items-center justify-center gap-2 py-1 text-ink-mute">
                    <span className="h-px flex-1 bg-line" />
                    <span data-slot="agent-handoff-arrow-wide" className="inline-flex shrink-0">
                      <Icon name="moveRight" className="size-3.5 shrink-0 rtl:-scale-x-100" />
                    </span>
                    <span data-slot="agent-handoff-arrow-narrow" className="hidden shrink-0">
                      <Icon name="moveDown" className="size-3.5 shrink-0" />
                    </span>
                    <span className="h-px flex-1 bg-line" />
                  </div>

                  {columnHandoffs.length > 0 ? (
                    <ul role="list" aria-label={agent.name} className="m-0 flex list-none flex-col gap-3 p-0">
                      {columnHandoffs.map((handoff) => {
                        const matchedTask = taskByTitle.get(handoff.task)
                        const destination = agents.find((receiver) => receiver.id === handoff.to)
                        const fromIdx = agentIndexMap.get(matchedTask?.agent ?? handoff.to) ?? -1
                        const canPushForward =
                          onAssign !== undefined && matchedTask !== undefined && canAssignForward(fromIdx, agents.length - 1)
                        const isPicked = picked?.sourceId === handoff.id
                        const isCardExpanded = expandedCards[handoff.id] === true
                        const lostItems = handoff.items.filter((item) => item.lost)
                        const passedCount = handoff.items.length - lostItems.length
                        const visibleItems = isCardExpanded ? handoff.items : previewHandoffItems(handoff.items, PREVIEW_ITEMS)
                        const hasOverflow = handoff.items.length > PREVIEW_ITEMS

                        return (
                          <li key={handoff.id} className="min-w-0">
                            <div
                              draggable={canPushForward}
                              onDragStart={(event) => {
                                if (!canPushForward || !matchedTask) return
                                event.dataTransfer.effectAllowed = 'move'
                                event.dataTransfer.setData('text/plain', handoff.id)
                                setPicked({ task: matchedTask, fromIndex: fromIdx, sourceId: handoff.id })
                              }}
                              onDragEnd={() => {
                                setPicked(null)
                                setDragOverAgentId(null)
                              }}
                            >
                              <article
                                data-slot="agent-handoff-card"
                                aria-label={words.fromTo(agent.name, destination?.name ?? handoff.to)}
                                data-picked={isPicked ? '' : undefined}
                                className={cn(
                                  'flex min-w-0 flex-col gap-2 rounded-lg bg-raised p-3 shadow-xs',
                                  isPicked && 'ring-2 ring-ring',
                                )}
                              >
                              {/* Handoff card header */}
                              <div className="flex min-w-0 items-start justify-between gap-2">
                                <div className="flex min-w-0 flex-1 items-center gap-2">
                                  {matchedTask?.logo ? (
                                    <span aria-hidden="true" className="inline-flex size-4 shrink-0 items-center justify-center">
                                      {matchedTask.logo}
                                    </span>
                                  ) : null}
                                  <span dir="auto" title={handoff.task} className="min-w-0 truncate text-xs font-medium text-ink">
                                    {handoff.task}
                                  </span>
                                </div>
                                {canPushForward && matchedTask ? (
                                  <Tooltip label={isPicked ? words.cancelAssign : words.assignTask(matchedTask.title)} animated={animated}>
                                    <Button
                                      data-slot="agent-handoff-assign-btn"
                                      variant="ghost"
                                      size="xs"
                                      animated={animated}
                                      aria-pressed={isPicked}
                                      aria-label={isPicked ? words.cancelAssign : words.assignTask(matchedTask.title)}
                                      onClick={(event) => togglePickup(matchedTask, fromIdx, handoff.id, event.currentTarget)}
                                    >
                                      <Icon name={isPicked ? 'close' : 'forward'} className={cn(!isPicked && 'rtl:-scale-x-100')} />
                                    </Button>
                                  </Tooltip>
                                ) : null}
                              </div>

                              {/* Summary pills: passed vs left behind */}
                              <div className="flex flex-wrap items-center gap-2">
                                {handoff.to !== nextAgent.id ? <Badge variant="outline">{words.fromTo(agent.name, destination?.name ?? handoff.to)}</Badge> : null}
                                <Badge variant="secondary">{words.passedCount(passedCount)}</Badge>
                                {lostItems.length > 0 ? (
                                  <Badge variant="secondary" tone="warning">
                                    {words.lostCount(lostItems.length)}
                                  </Badge>
                                ) : null}
                              </div>

                              {handoff.note ? (
                                <p dir="auto" className="m-0 text-2xs text-ink-soft wrap-anywhere">
                                  {handoff.note}
                                </p>
                              ) : null}

                              {/* Handed-over items */}
                              {handoff.items.length > 0 ? (
                                <ul
                                  data-slot="agent-handoff-items"
                                  role="list"
                                  aria-label={words.itemsLabel(handoff.task)}
                                  className="m-0 flex list-none flex-col gap-1 border-t border-line pt-2 p-0"
                                >
                                  {visibleItems.map((item) => {
                                    const kind = item.kind ?? 'note'
                                    const lostKey = `${handoff.id}:${item.id}`
                                    const lostOpen = expandedLost[lostKey] === true
                                    const revealLost = motionAllowed && pressedLost === lostKey

                                    if (item.lost && !item.why && !onRestore) {
                                      return (
                                        <li key={item.id} data-slot="agent-handoff-item" data-lost="" className="flex min-h-6 min-w-0 items-center gap-2 px-1 text-xs text-ink-mute">
                                          <Icon name={KIND_ICON[kind]} aria-hidden="true" className="size-3.5 shrink-0 text-warning" />
                                          <span className="sr-only">{words.lostCount(1)}: </span>
                                          <span dir="auto" className="min-w-0 flex-1 line-through wrap-anywhere">{item.label}</span>
                                        </li>
                                      )
                                    }
                                    if (item.lost) {
                                      return (
                                        <li key={item.id} data-slot="agent-handoff-item" data-lost="" className="flex min-w-0 flex-col gap-1">
                                          <button
                                            type="button"
                                            data-slot="agent-handoff-lost-trigger"
                                            aria-expanded={lostOpen}
                                            title={item.why ?? words.whyLost(item.label)}
                                            onClick={(event) => {
                                              setPressedLost(motionAllowed && event.detail > 0 ? lostKey : null)
                                              setExpandedLost((prev) => ({ ...prev, [lostKey]: !prev[lostKey] }))
                                            }}
                                            className={cn(
                                              'flex min-h-7 w-full items-center gap-2 rounded-sm px-1 text-start text-xs text-ink-mute hover:bg-ink/4 hover:text-ink active:bg-ink/9 pointer-coarse:min-h-11',
                                              EASE_COLOURS,
                                              FOCUS_RING,
                                            )}
                                          >
                                            <Icon name={KIND_ICON[kind]} aria-hidden="true" className="size-3.5 shrink-0 text-warning" />
                                            <span className="sr-only">{words.lostCount(1)} · {words.kinds[kind]}: </span>
                                            <span dir="auto" className="min-w-0 flex-1 truncate line-through">
                                              {item.label}
                                            </span>
                                            <Icon
                                              name="chevronDown"
                                              aria-hidden="true"
                                              className={cn('size-3 shrink-0', lostOpen && 'rotate-180')}
                                            />
                                          </button>
                                          {lostOpen || revealLost ? (
                                            <div
                                              data-slot="agent-handoff-lost-detail"
                                              data-reveal={revealLost ? '' : undefined}
                                              hidden={!lostOpen}
                                              inert={!lostOpen}
                                              className="flex flex-col gap-2 border-s-2 border-warning ps-3 py-1 ms-2"
                                            >
                                              {item.why ? (
                                                <p dir="auto" className="m-0 text-2xs text-ink-soft wrap-anywhere">
                                                  {item.why}
                                                </p>
                                              ) : null}
                                              {onRestore ? (
                                                <Button
                                                  data-slot="agent-handoff-restore"
                                                  variant="outline"
                                                  size="xs"
                                                  animated={animated}
                                                  aria-label={words.restoreOf(item.label)}
                                                  className="self-start"
                                                  onClick={() => handleRestore(handoff, item)}
                                                >
                                                  <Icon name="undo" />
                                                  {words.restore}
                                                </Button>
                                              ) : null}
                                            </div>
                                          ) : null}
                                        </li>
                                      )
                                    }

                                    return (
                                      <li
                                        key={item.id}
                                        data-slot="agent-handoff-item"
                                        className="flex min-h-6 items-center gap-2 px-1 text-xs text-ink-soft"
                                      >
                                        <Icon name={KIND_ICON[kind]} aria-hidden="true" className="size-3.5 shrink-0 text-ink-mute" />
                                        <span className="sr-only">{words.kinds[kind]}: </span>
                                        <span dir="auto" title={item.label} className="min-w-0 flex-1 truncate">
                                          {item.label}
                                        </span>
                                      </li>
                                    )
                                  })}
                                </ul>
                              ) : null}

                              {hasOverflow ? (
                                <Button
                                  data-slot="agent-handoff-expand"
                                  variant="ghost"
                                  size="xs"
                                  animated={animated}
                                  aria-expanded={isCardExpanded}
                                  className="self-start text-2xs text-ink-mute hover:text-ink"
                                  onClick={() =>
                                    setExpandedCards((prev) => ({ ...prev, [handoff.id]: !prev[handoff.id] }))
                                  }
                                >
                                  {isCardExpanded ? words.showFewer : words.showAll(handoff.items.length)}
                                </Button>
                              ) : null}

                              {/* Optional resume command with Sigrid CopyButton */}
                              {handoff.command ? (
                                <div
                                  data-slot="agent-handoff-command"
                                  className="flex min-w-0 items-center justify-between gap-2 border-t border-line pt-2"
                                >
                                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="text-2xs font-medium text-ink-mute">{words.resumeCommand}</span>
                                    <code
                                      dir="ltr"
                                      title={handoff.command}
                                      className="min-w-0 truncate font-mono text-2xs text-ink"
                                    >
                                      {handoff.command}
                                    </code>
                                  </div>
                                  <CopyButton
                                    value={handoff.command}
                                    label={words.copyCommand}
                                    size="icon-xs"
                                    animated={animated}
                                  />
                                </div>
                              ) : null}
                            </article>
                            </div>
                          </li>
                        )
                      })}
                    </ul>
                  ) : null}
                </div>
              ) : null}
            </React.Fragment>
          )
        })}
      </div>

      <span data-slot="agent-handoff-sr" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  )
}

export { AgentHandoff }
