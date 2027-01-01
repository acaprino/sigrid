// Isolated bench for `Toasts` and `PortalContainerProvider` (inline preview, portaled AppShell notices staying
// interactive behind an outer modal Dialog, scoped portal host `--toasts-room` lifecycle, error priority & eviction,
// undo + key hint, quick-choice actions, pause on hover/focus, timer + progress bar, stack variants, swipe, and RTL).
import * as React from 'react'
import { PortalContainerProvider } from '../../src/index'
import { AppShell } from '../../src/layout'
import {
  Button, Cluster, Column, DialogClose, DialogContent, DialogRoot, DialogTitle, DialogTrigger, Heading, Separator, Text,
} from '../../src/primitives'
import { Toasts, type ToastItem, type ToastsProps } from '../../src/components'

type StackVariant = NonNullable<ToastsProps['variant']>
type DurationChoice = 'off' | '700' | '6000'

const DETAIL_SUBJECTS = ['Quarterly report', 'Lunch on Friday', 'Invoice 2041', 'Re: Travel plan', 'Welcome aboard', 'Minutes of the board', 'Your receipt']

const VARIANTS: readonly StackVariant[] = ['column', 'stack-up', 'stack-down', 'stack-flat']

export default function ToastsBench() {
  const nextId = React.useRef(1)
  // A count of its own: the ids of the other notices stay what the spec names.
  const nextDeadline = React.useRef(1)
  const nextDetails = React.useRef(1)
  const [scopedHost, setScopedHost] = React.useState<HTMLDivElement | null>(null)

  // Overlay-portal parity state (mirrors `test/overlay-portals.test.tsx`).
  const [shellMounted, setShellMounted] = React.useState(false)
  const [shellUndoCount, setShellUndoCount] = React.useState(0)
  const [scopedMounted, setScopedMounted] = React.useState(false)

  // Inline preview state (starts with the exact parity notice, plus optional extra narrow-wrap / stack items).
  const [inlineVariant, setInlineVariant] = React.useState<StackVariant>('column')
  const [inlineLongAdded, setInlineLongAdded] = React.useState(false)
  const [inlineUndoCount, setInlineUndoCount] = React.useState(0)

  // Interactive portaled notices state (mounts portaled `<Toasts>` only when non-empty and `shellMounted` is false,
  // so `AppShell` owns the sole `body > [data-sigrid-portal="notice"]` during the outer modal Dialog check).
  const [portaledItems, setPortaledItems] = React.useState<ToastItem[]>([])
  const [portaledVariant, setPortaledVariant] = React.useState<StackVariant>('column')
  const [durationChoice, setDurationChoice] = React.useState<DurationChoice>('off')
  const [maxCount, setMaxCount] = React.useState<number>(10)
  const [animated, setAnimated] = React.useState(false)
  const [undoCount, setUndoCount] = React.useState(0)
  const [dismissedIds, setDismissedIds] = React.useState<string[]>([])
  const [quickTag, setQuickTag] = React.useState<'urgent' | 'later' | null>(null)

  const handlePortaledDismiss = React.useCallback((id: string) => {
    setPortaledItems((prev) => prev.filter((item) => item.id !== id))
    setDismissedIds((prev) => [...prev, id])
  }, [])

  const inlineItems = React.useMemo<ToastItem[]>(() => {
    const base: ToastItem[] = [
      {
        id: 'sample',
        text: 'Inline preview notice',
        undo: {
          label: 'Undo inline',
          onClick: () => setInlineUndoCount((n) => n + 1),
        },
      },
    ]
    if (inlineLongAdded) {
      base.push({
        id: 'inline-long',
        text: 'Long synchronization notice confirming that offline workspace edits and attachments were archived safely',
      })
    }
    return base
  }, [inlineLongAdded])

  const shellItems = React.useMemo<ToastItem[]>(
    () => [
      {
        id: 'notice',
        text: 'Task archived',
        undo: {
          label: 'Undo archive',
          onClick: () => setShellUndoCount((n) => n + 1),
        },
      },
    ],
    [],
  )

  const scopedItems = React.useMemo<ToastItem[]>(
    () => [{ id: 'scoped', text: 'Scoped preview notice' }],
    [],
  )

  const resolvedPortaledItems = React.useMemo<ToastItem[]>(
    () =>
      portaledItems.map((item) => {
        if (!item.id.startsWith('actions-')) return item
        return {
          ...item,
          actions: [
            {
              label: 'Priority',
              items: [
                {
                  id: 'urgent',
                  label: 'Urgent',
                  pressed: quickTag === 'urgent',
                  onClick: () => setQuickTag((prev) => (prev === 'urgent' ? null : 'urgent')),
                },
                {
                  id: 'later',
                  label: 'Later',
                  pressed: quickTag === 'later',
                  onClick: () => setQuickTag((prev) => (prev === 'later' ? null : 'later')),
                },
              ],
            },
          ],
        }
      }),
    [portaledItems, quickTag],
  )

  const addPlain = () => {
    const num = nextId.current++
    setPortaledItems((prev) => [...prev, { id: `plain-${num}`, text: `Draft saved ${num}` }])
  }

  const addUndo = () => {
    const num = nextId.current++
    setPortaledItems((prev) => [
      ...prev,
      {
        id: `undo-${num}`,
        text: `Folder moved ${num}`,
        undo: {
          label: 'Undo move',
          hint: 'Z',
          onClick: () => setUndoCount((n) => n + 1),
        },
      },
    ])
  }

  const addError = () => {
    const num = nextId.current++
    setPortaledItems((prev) => [
      ...prev,
      {
        id: `error-${num}`,
        text: `Sync failed ${num}`,
        kind: 'error',
      },
    ])
  }

  const addActions = () => {
    const num = nextId.current++
    setPortaledItems((prev) => [
      ...prev,
      {
        id: `actions-${num}`,
        text: `Note filed ${num}`,
      },
    ])
  }

  const addLong = () => {
    const num = nextId.current++
    setPortaledItems((prev) => [
      ...prev,
      {
        id: `long-${num}`,
        text: 'Long synchronization notice confirming that offline workspace edits and attachments were archived safely',
      },
    ])
  }

  // One notice for several things: it lists them while the mouse rests on it, or from its arrow. Each line takes its
  // own thing back and leaves the notice; the notice's Undo takes back all that are left.
  const addDetails = () => {
    const num = nextDetails.current++
    const id = `details-${num}`
    const without = (subject: string) => setPortaledItems((prev) => prev.map((item) => {
      if (item.id !== id) return item
      const details = (item.details ?? []).filter((line) => typeof line !== 'string' && line.id !== subject)
      return { ...item, text: `Archived: ${details.length} messages`, details }
    }))
    setPortaledItems((prev) => [
      ...prev,
      {
        id,
        text: `Archived: ${DETAIL_SUBJECTS.length} messages`,
        details: DETAIL_SUBJECTS.map((subject) => ({ id: subject, text: subject, undo: { onClick: () => { setUndoCount((n) => n + 1); without(subject) } } })),
        undo: { onClick: () => setUndoCount((n) => n + 1) },
      },
    ])
  }

  // An Undo that something outside the page honours for two and a half seconds: the notice ends then, held or not.
  const addDeadline = () => {
    const num = nextDeadline.current++
    setPortaledItems((prev) => [
      ...prev,
      {
        id: `deadline-${num}`,
        text: `Message archived ${num}`,
        deadline: Date.now() + 2500,
        undo: {
          label: 'Undo archive',
          onClick: () => setUndoCount((n) => n + 1),
        },
      },
    ])
  }

  const clearPortaled = () => {
    setPortaledItems([])
    setDismissedIds([])
  }

  const durationMs = durationChoice === 'off' ? undefined : Number(durationChoice)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Toasts bench</Heading>
        <Text variant="muted" data-testid="toasts-telemetry">
          shellUndo:{shellUndoCount} inlineUndo:{inlineUndoCount} undo:{undoCount} tag:{quickTag ?? 'none'} dismissed:{dismissedIds.join(',') || 'none'} count:{portaledItems.length}
        </Text>
      </Column>

      {/* Section 1: Inline preview (in-flow Toasts + narrow width wrapping & inline stacking). */}
      <Column gap="md" data-testid="inline-section">
        <Heading level={2}>Inline preview</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={inlineLongAdded}
            onClick={() => setInlineLongAdded((v) => !v)}
          >
            {inlineLongAdded ? 'Hide long inline' : 'Add long inline'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={inlineVariant === 'stack-up'}
            onClick={() => setInlineVariant((v) => (v === 'column' ? 'stack-up' : 'column'))}
          >
            Inline stack
          </Button>
        </Cluster>
        <Toasts inline variant={inlineVariant} items={inlineItems} />
      </Column>

      <Separator decorative />

      {/* Section 2: AppShell notice portal + outer modal Dialog + scoped PortalContainerProvider. */}
      <Column gap="md" data-testid="portal-section">
        <Heading level={2}>Portals and modal dialog</Heading>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={shellMounted}
            onClick={() => {
              setPortaledItems([])
              setShellMounted((v) => !v)
            }}
          >
            {shellMounted ? 'Unmount AppShell' : 'Mount AppShell'}
          </Button>
          <DialogRoot>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">Open dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Project</DialogTitle>
              <Text variant="muted">Outer modal dialog stays open when clicking a notice action.</Text>
              <DialogClose asChild>
                <Button variant="outline" size="sm">Close project</Button>
              </DialogClose>
            </DialogContent>
          </DialogRoot>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={scopedMounted}
            onClick={() => setScopedMounted((v) => !v)}
          >
            {scopedMounted ? 'Unmount scoped' : 'Mount scoped'}
          </Button>
        </Cluster>

        <div ref={setScopedHost} data-testid="scoped-portal-host" />
        {scopedMounted && scopedHost ? (
          <PortalContainerProvider container={scopedHost}>
            <Toasts items={scopedItems} />
          </PortalContainerProvider>
        ) : null}
      </Column>

      <Separator decorative />

      {/* Section 3: Interactive portaled Toasts (variants, tones/error, undo, actions, timers, eviction, animated). */}
      <Column gap="md" data-testid="live-section">
        <Heading level={2}>Portaled notices</Heading>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" onClick={addPlain}>Add plain</Button>
          <Button variant="outline" size="sm" onClick={addUndo}>Add undo</Button>
          <Button variant="outline" size="sm" onClick={addError}>Add error</Button>
          <Button variant="outline" size="sm" onClick={addActions}>Add actions</Button>
          <Button variant="outline" size="sm" onClick={addLong}>Add long</Button>
          <Button variant="outline" size="sm" onClick={addDeadline}>Add deadline</Button>
          <Button variant="outline" size="sm" onClick={addDetails}>Add details</Button>
          <Button variant="ghost" size="sm" onClick={clearPortaled}>Clear all</Button>
        </Cluster>
        <Cluster gap="md" wrap>
          {VARIANTS.map((v) => (
            <Button
              key={v}
              variant="outline"
              size="sm"
              aria-pressed={portaledVariant === v}
              onClick={() => setPortaledVariant(v)}
            >
              Mode: {v}
            </Button>
          ))}
        </Cluster>
        <Cluster gap="md" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={durationChoice === 'off'}
            onClick={() => setDurationChoice('off')}
          >
            Timer: off
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={durationChoice === '700'}
            onClick={() => setDurationChoice('700')}
          >
            Timer: 700ms
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={durationChoice === '6000'}
            onClick={() => setDurationChoice('6000')}
          >
            Timer: 6s
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={maxCount === 3}
            onClick={() => setMaxCount((m) => (m === 3 ? 10 : 3))}
          >
            Cap max 3
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={animated}
            onClick={() => setAnimated((v) => !v)}
          >
            Animated
          </Button>
        </Cluster>
      </Column>

      {!shellMounted && resolvedPortaledItems.length > 0 ? (
        <Toasts
          items={resolvedPortaledItems}
          max={maxCount}
          variant={portaledVariant}
          durationMs={durationMs}
          onDismiss={handlePortaledDismiss}
          animated={animated}
        />
      ) : null}

      {shellMounted ? (
        <AppShell desktop contentLabel="Tasks">
          <Column gap="sm" pad="md">
            <Text variant="muted">Desktop shell hosting a portaled task notice.</Text>
            <Toasts items={shellItems} />
          </Column>
        </AppShell>
      ) : null}
    </Column>
  )
}
