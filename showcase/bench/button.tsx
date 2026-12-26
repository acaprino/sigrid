// Isolated bench for `Button` (variants, sizes, async morph/lock, hold, pop, magnetic, expandLabel, disabledReason, glass, inline truncation).
import * as React from 'react'
import { ACTION_DISPLAY_MODES, ActionDisplayProvider, type ActionDisplay } from '../../src/index'
import { Button, Cluster, Column, Count, Heading, Icon, Separator, Text } from '../../src/primitives'

type Deferred = {
  resolve: (value: boolean) => void
  reject: (reason?: unknown) => void
}

export default function ButtonBench() {
  const [clicks, setClicks] = React.useState(0)
  const [asyncCalls, setAsyncCalls] = React.useState(0)
  const [asyncPending, setAsyncPending] = React.useState(false)
  const deferredRef = React.useRef<Deferred | null>(null)

  const [holdCount, setHoldCount] = React.useState(0)
  const [asChildHoldLog, setAsChildHoldLog] = React.useState('')
  const [liked, setLiked] = React.useState(false)
  const [details, setDetails] = React.useState(true)
  const [running, setRunning] = React.useState(true)
  const [blockedClicks, setBlockedClicks] = React.useState(0)
  const [actionMode, setActionMode] = React.useState<ActionDisplay>('icons')

  const startAsyncSave = React.useCallback(() => {
    setAsyncCalls((n) => n + 1)
    setAsyncPending(true)
    return new Promise<boolean>((resolve, reject) => {
      deferredRef.current = { resolve, reject }
    }).finally(() => {
      deferredRef.current = null
      setAsyncPending(false)
    })
  }, [])

  const finishAsync = (outcome: 'ok' | 'false' | 'reject') => {
    const current = deferredRef.current
    if (!current) return
    if (outcome === 'ok') current.resolve(true)
    else if (outcome === 'false') current.resolve(false)
    else current.reject(new Error('save rejected'))
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Button bench</Heading>
        <Text variant="muted" data-testid="button-telemetry">
          clicks:{clicks} async:{asyncCalls} hold:{holdCount} blocked:{blockedClicks} asChild:{asChildHoldLog || 'none'}
        </Text>
      </Column>

      {/* Variants & async morph (only ONE solid `default` button on the page to satisfy R3). */}
      <Column gap="sm">
        <Heading level={2}>Variants and async morph</Heading>
        <Cluster gap="sm" wrap>
          <Button
            morph
            loadingText="Saving…"
            confirmText="Saved"
            onAction={startAsyncSave}
            data-testid="primary-async"
          >
            Save changes
          </Button>
          <Button variant="outline" onClick={() => setClicks((n) => n + 1)}>Outline</Button>
          <Button variant="secondary" onClick={() => setClicks((n) => n + 1)}>Secondary</Button>
          <Button variant="ghost" onClick={() => setClicks((n) => n + 1)}>Ghost</Button>
          <Button variant="destructive" onClick={() => setClicks((n) => n + 1)}>Delete</Button>
          <Button variant="link" onClick={() => setClicks((n) => n + 1)}>Learn more</Button>
          <Button morph variant="outline" onClick={() => setClicks((n) => n + 1)} data-testid="morph-outline">Sync now</Button>
          <Button morph variant="secondary" onClick={() => setClicks((n) => n + 1)} data-testid="morph-secondary">Refresh</Button>
          <Button variant="ghost" aria-pressed={details} onClick={() => setDetails((v) => !v)} data-testid="toggled-ghost">Details</Button>
        </Cluster>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" disabled={!asyncPending} onClick={() => finishAsync('ok')}>
            Resolve async
          </Button>
          <Button variant="outline" size="sm" disabled={!asyncPending} onClick={() => finishAsync('false')}>
            Refuse async
          </Button>
          <Button variant="outline" size="sm" disabled={!asyncPending} onClick={() => finishAsync('reject')}>
            Reject async
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Sizes and inline truncation */}
      <Column gap="sm">
        <Heading level={2}>Sizes and truncation</Heading>
        <Cluster gap="sm" wrap align="center">
          <Button variant="outline" size="xs" data-testid="size-xs">Extra small</Button>
          <Button variant="outline" size="sm" data-testid="size-sm">Small</Button>
          <Button variant="outline" size="default" data-testid="size-md">Default</Button>
          <Button variant="outline" size="lg" data-testid="size-lg">Large</Button>
          <Button variant="outline" size="icon" aria-label="Add item" data-testid="size-icon">
            <Icon name="plus" />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Close panel" data-testid="size-icon-sm">
            <Icon name="close" />
          </Button>
          <Button variant="outline" size="icon-sm" aria-label="Notifications" data-testid="size-icon-count">
            <Icon name="notifications" />
            <Count value={120} label="unread" />
          </Button>
        </Cluster>
        <div className="min-w-0 max-w-full">
          <Button variant="link" size="inline" data-testid="size-inline">
            <Text truncate>
              Quarterly studio architecture review documentation and migration checklist for every workspace member
            </Text>
          </Button>
        </div>
      </Column>

      <Separator decorative />

      {/* Interactive micro-patterns: hold, asChild hold, pop toggle, disabledReason, magnetic, expandLabel, glass */}
      <Column gap="sm">
        <Heading level={2}>Deliberate and tactile actions</Heading>
        <Cluster gap="sm" wrap align="center">
          <Button
            variant="destructive"
            hold={500}
            holdText="Keep holding…"
            confirmText="Sent"
            onAction={() => setHoldCount((n) => n + 1)}
            data-testid="hold-btn"
          >
            Hold to send
          </Button>
          <Button
            asChild
            variant="outline"
            hold={300}
            onAction={(event) => setAsChildHoldLog(`${event.type}:${event.detail}`)}
          >
            <button type="button">Apply via keyboard</button>
          </Button>
          <Button
            variant="ghost"
            color="red"
            pop
            aria-pressed={liked}
            onClick={() => setLiked((v) => !v)}
          >
            <Icon name="love" filled={liked} /> Like
          </Button>
          <Button
            variant="outline"
            disabled
            disabledReason="Pick a time first"
            onClick={() => setBlockedClicks((n) => n + 1)}
          >
            Book class
          </Button>
          <Button
            variant="ghost"
            disabled={!running}
            disabledReason={running ? undefined : 'Not running'}
            onClick={() => setRunning(false)}
          >
            Stop
          </Button>
          <Button variant="outline" size="sm" onClick={() => setRunning(true)}>
            Restart
          </Button>
        </Cluster>
        <Cluster gap="sm" wrap align="center">
          <Button variant="outline" magnetic={8}>
            Upgrade plan
          </Button>
          <Button variant="outline" expandLabel="New project">
            <Icon name="plus" />
          </Button>
          <Button variant="outline" glass="dark">
            Play media
          </Button>
          <Button variant="outline" glass="frosted">
            Pause media
          </Button>
          <Button variant="outline">
            Plain control
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Configurable ActionDisplay (icons / both / labels, R3 destructive verb protection, per-button override) */}
      <Column gap="sm">
        <Heading level={2}>Action display</Heading>
        <Cluster gap="xs" wrap>
          {ACTION_DISPLAY_MODES.map((mode) => (
            <Button
              key={mode}
              variant="outline"
              size="xs"
              aria-pressed={actionMode === mode}
              onClick={() => setActionMode(mode)}
              data-testid={`action-mode-${mode}`}
            >
              {mode === 'icons' ? 'Mode: icons' : mode === 'both' ? 'Mode: both' : 'Mode: labels'}
            </Button>
          ))}
        </Cluster>
        <ActionDisplayProvider value={actionMode}>
          <Cluster gap="sm" wrap align="center">
            <Button variant="ghost" size="sm" icon={<Icon name="check" />} onClick={() => setClicks((n) => n + 1)} data-testid="action-done">
              Done
            </Button>
            <Button variant="ghost" size="sm" icon={<Icon name="close" />} onClick={() => setClicks((n) => n + 1)} data-testid="action-remove">
              Remove
            </Button>
            <Button variant="destructive" size="sm" icon={<Icon name="delete" />} onClick={() => setClicks((n) => n + 1)} data-testid="action-delete">
              Delete item
            </Button>
            <Button variant="outline" size="sm" icon={<Icon name="check" />} actionDisplay="both" onClick={() => setClicks((n) => n + 1)} data-testid="action-override">
              Pinned both
            </Button>
          </Cluster>
        </ActionDisplayProvider>
      </Column>
    </Column>
  )
}
