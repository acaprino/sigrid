// Isolated bench for `ConfirmDialog` (destructive vs default tone, safe initial focus on Cancel, custom cancelLabel,
// children details, async busy pending / rejection recovery / retry resolution) and `ConfirmButton` (two-step arming,
// 400ms same-gesture double-click guard, Escape/blur/timeout disarm, keyboard activation, disabled state,
// and an icon shown alone).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Icon, Separator, Text, TextList } from '../../src/primitives'
import { ConfirmButton, ConfirmDialog, Note } from '../../src/components'

type Deferred = {
  resolve: () => void
  reject: (reason?: unknown) => void
}

export default function ConfirmDialogBench() {
  const [deleteOpen, setDeleteOpen] = React.useState(false)
  const [deletedCount, setDeletedCount] = React.useState(0)

  const [publishOpen, setPublishOpen] = React.useState(false)
  const [publishedCount, setPublishedCount] = React.useState(0)

  const [asyncOpen, setAsyncOpen] = React.useState(false)
  const [asyncBusy, setAsyncBusy] = React.useState(false)
  const [asyncCalls, setAsyncCalls] = React.useState(0)
  const [asyncDone, setAsyncDone] = React.useState(0)
  const [asyncError, setAsyncError] = React.useState<string | null>(null)
  const deferredRef = React.useRef<Deferred | null>(null)

  const [resetCount, setResetCount] = React.useState(0)
  const [cacheClears, setCacheClears] = React.useState(0)
  const [drafts, setDrafts] = React.useState(0)
  const [disabledCalls, setDisabledCalls] = React.useState(0)

  const handleAsyncOpenChange = React.useCallback((next: boolean) => {
    setAsyncOpen(next)
    if (!next) {
      setAsyncError(null)
    }
  }, [])

  const startAsyncDispatch = React.useCallback(() => {
    if (deferredRef.current) return
    setAsyncCalls((n) => n + 1)
    setAsyncError(null)
    setAsyncBusy(true)
    const pending = new Promise<void>((resolve, reject) => {
      deferredRef.current = { resolve, reject }
    })
    pending.then(
      () => {
        deferredRef.current = null
        setAsyncBusy(false)
        setAsyncDone((n) => n + 1)
        setAsyncOpen(false)
      },
      (error: unknown) => {
        deferredRef.current = null
        setAsyncBusy(false)
        setAsyncError(error instanceof Error ? error.message : 'Request failed.')
      },
    )
  }, [])

  const finishAsync = (outcome: 'resolve' | 'reject') => {
    const current = deferredRef.current
    if (!current) return
    if (outcome === 'resolve') current.resolve()
    else current.reject(new Error('Server timeout — try again.'))
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Confirm dialog bench</Heading>
        <Text variant="muted" data-testid="confirm-telemetry">
          deleted:{deletedCount} published:{publishedCount} asyncCalls:{asyncCalls} asyncDone:{asyncDone} resets:{resetCount} cache:{cacheClears} drafts:{drafts} disabled:{disabledCalls}
        </Text>
      </Column>

      {/* ConfirmDialog triggers (all outline so zero solid buttons rest on stage, satisfying R3) */}
      <Column gap="sm">
        <Heading level={2}>Confirmation dialogs</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" onClick={() => setDeleteOpen(true)}>
            Delete project
          </Button>
          <Button variant="outline" onClick={() => setPublishOpen(true)}>
            Publish release
          </Button>
          <Button variant="outline" onClick={() => setAsyncOpen(true)}>
            Send newsletter
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* ConfirmButton inline two-step confirmation */}
      <Column gap="sm">
        <Heading level={2}>Inline confirmation buttons</Heading>
        <Cluster gap="sm" wrap>
          <ConfirmButton
            data-testid="confirm-reset"
            confirmLabel="Reset now?"
            onConfirm={() => setResetCount((n) => n + 1)}
          >
            Reset workspace
          </ConfirmButton>
          <ConfirmButton
            data-testid="confirm-timeout"
            confirmLabel="Clear cache?"
            timeout={700}
            onConfirm={() => setCacheClears((n) => n + 1)}
          >
            Clear cache
          </ConfirmButton>
          <ConfirmButton
            data-testid="confirm-disabled"
            confirmLabel="Purge now?"
            disabled
            onConfirm={() => setDisabledCalls((n) => n + 1)}
          >
            Purge locked
          </ConfirmButton>
          <ConfirmButton
            data-testid="confirm-icon"
            icon={<Icon name="delete" />}
            confirmLabel="Discard now?"
            onConfirm={() => setDrafts((n) => n + 1)}
          >
            Discard draft
          </ConfirmButton>
        </Cluster>
      </Column>

      {/* Destructive ConfirmDialog (default destructive={true}) with itemized children */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete «Budget 2026»?"
        description="Its 14 tasks are deleted too. This cannot be undone."
        confirmLabel="Delete the project"
        onConfirm={() => {
          setDeletedCount((n) => n + 1)
          setDeleteOpen(false)
        }}
      >
        <TextList
          items={[
            '14 active tasks across 3 milestones',
            '6 attached invoices and audit notes',
          ]}
        />
      </ConfirmDialog>

      {/* Non-destructive ConfirmDialog (destructive={false}) with custom cancelLabel */}
      <ConfirmDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        destructive={false}
        title="Publish version 2.4?"
        description="Once published, release notes are sent to all subscribers."
        confirmLabel="Publish now"
        cancelLabel="Not now"
        onConfirm={() => {
          setPublishedCount((n) => n + 1)
          setPublishOpen(false)
        }}
      />

      {/* Async ConfirmDialog: busy locks dismissal, rejection keeps dialog open, retry resolves and closes */}
      <ConfirmDialog
        open={asyncOpen}
        onOpenChange={handleAsyncOpenChange}
        destructive={false}
        busy={asyncBusy}
        title="Send to 240 subscribers?"
        description="Once sent, the dispatch cannot be recalled."
        confirmLabel="Send dispatch"
        onConfirm={startAsyncDispatch}
      >
        <Column gap="sm">
          {asyncError ? (
            <Note tone="error" title="Dispatch failed">
              {asyncError}
            </Note>
          ) : null}
          {asyncBusy ? (
            <Cluster gap="sm" wrap>
              <Button variant="outline" onClick={() => finishAsync('reject')}>
                Reject request
              </Button>
              <Button variant="outline" onClick={() => finishAsync('resolve')}>
                Resolve request
              </Button>
            </Cluster>
          ) : null}
        </Column>
      </ConfirmDialog>
    </Column>
  )
}
