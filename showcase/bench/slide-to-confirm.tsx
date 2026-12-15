// Isolated bench for `SlideToConfirm` (keyboard refusal/commit mirroring legacy `test/interaction.test.tsx`,
// pointer & touch drag, async busy/refuse/reject/resolve, destructive tone, and disabled state).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Separator, SlideToConfirm, Text } from '../../src/primitives'

type Deferred = {
  resolve: (value: boolean) => void
  reject: (reason?: unknown) => void
}

export default function SlideToConfirmBench() {
  const [allowTicket, setAllowTicket] = React.useState(false)
  const [ticketConfirmed, setTicketConfirmed] = React.useState(false)
  const [ticketCalls, setTicketCalls] = React.useState(0)

  const [dragConfirmed, setDragConfirmed] = React.useState(false)
  const [dragCalls, setDragCalls] = React.useState(0)

  const [asyncConfirmed, setAsyncConfirmed] = React.useState(false)
  const [asyncPending, setAsyncPending] = React.useState(false)
  const [asyncCalls, setAsyncCalls] = React.useState(0)
  const deferredRef = React.useRef<Deferred | null>(null)

  const [destructiveConfirmed, setDestructiveConfirmed] = React.useState(false)
  const [disabledCalls, setDisabledCalls] = React.useState(0)

  const startAsyncConfirm = React.useCallback(() => {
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
    else current.reject(new Error('order rejected'))
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>SlideToConfirm bench</Heading>
        <Text variant="muted" data-testid="slide-telemetry">
          allow:{String(allowTicket)} ticket:{String(ticketConfirmed)} ticketCalls:{ticketCalls} drag:{String(dragConfirmed)} dragCalls:{dragCalls} async:{String(asyncConfirmed)} asyncCalls:{asyncCalls} destructive:{String(destructiveConfirmed)} disabledCalls:{disabledCalls}
        </Text>
      </Column>

      {/* Legacy & keyboard commitment (`Slide to confirm` -> `Ticket confirmed`, refusal -> recoil, approval -> commit). */}
      <Column gap="md" data-testid="ticket-section">
        <Heading level={2}>Ticket confirmation</Heading>
        <SlideToConfirm
          label="Slide to confirm"
          confirmedLabel="Ticket confirmed"
          animated
          confirmed={ticketConfirmed}
          onConfirmedChange={setTicketConfirmed}
          onConfirm={() => {
            setTicketCalls((n) => n + 1)
            return allowTicket
          }}
        />
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={allowTicket}
            onClick={() => setAllowTicket((v) => !v)}
          >
            Toggle ticket approval
          </Button>
          <Button variant="outline" size="sm" onClick={() => setTicketConfirmed(false)}>
            Reset ticket
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Pointer, touch and RTL drag commitment. */}
      <Column gap="md" data-testid="drag-section">
        <Heading level={2}>Pointer and touch drag</Heading>
        <SlideToConfirm
          label="Slide to dispatch"
          confirmedLabel="Dispatched"
          animated
          confirmed={dragConfirmed}
          onConfirmedChange={setDragConfirmed}
          onConfirm={() => {
            setDragCalls((n) => n + 1)
            return true
          }}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setDragConfirmed(false)}>
            Reset drag
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Async promise lifecycle: busyLabel, resolve(false) refusal, rejection, and resolve(true) commit. */}
      <Column gap="md" data-testid="async-section">
        <Heading level={2}>Async confirmation</Heading>
        <SlideToConfirm
          label="Slide to submit order"
          busyLabel="Submitting…"
          confirmedLabel="Order submitted"
          animated
          confirmed={asyncConfirmed}
          onConfirmedChange={setAsyncConfirmed}
          onConfirm={startAsyncConfirm}
        />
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
          <Button variant="outline" size="sm" onClick={() => setAsyncConfirmed(false)}>
            Reset async
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Destructive variant (`tone="delete"`) and disabled state. */}
      <Column gap="md" data-testid="variants-section">
        <Heading level={2}>Destructive and disabled</Heading>
        <Column gap="md" data-testid="destructive-slot">
          <SlideToConfirm
            variant="destructive"
            label="Slide to purge"
            confirmedLabel="Purged"
            animated
            confirmed={destructiveConfirmed}
            onConfirmedChange={setDestructiveConfirmed}
            onConfirm={() => true}
          />
        </Column>
        <Column gap="md" data-testid="disabled-slot">
          <SlideToConfirm
            label="Slide locked"
            confirmedLabel="Unlocked"
            disabled
            onConfirm={() => {
              setDisabledCalls((n) => n + 1)
              return true
            }}
          />
        </Column>
      </Column>
    </Column>
  )
}
