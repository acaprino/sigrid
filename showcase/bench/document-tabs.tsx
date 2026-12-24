// Isolated bench for `DocumentTabs` and `DocumentTab`: covers `pill` vs `attached` (`edge="bottom"`/`"top"`,
// `surface="paper"`/`"raised"`, `flush="first"`/`"none"`/`"chosen"`), `onReselect` + `activation="manual"`,
// caller `onClick` without `onReselect`, status `tone="accent"` dot + steady truncated label, `closeDisabled`
// guard vs `×`/Delete/middle-click close, `onAdd`/`addLabel`/`addShortcut` and `ids` tabpanel linkage.
import * as React from 'react'
import { Button, Cluster, Column, Heading, Separator, Text } from '../../src/primitives'
import { DocumentTab, DocumentTabs } from '../../src/layout'
import { FOCUS_RING_INSET } from '../../src/lib/focus'
import { cn } from '../../src/lib/utils'

type DocEntry = {
  id: string
  title: string
  tone?: 'accent' | undefined
  closable?: boolean | undefined
  closeDisabled?: boolean | undefined
}

const INITIAL_PILL_DOCS: readonly DocEntry[] = [
  { id: 'a', title: 'Trip to Lisbon' },
  { id: 'b', title: 'Ideas' },
]

const INITIAL_UNDER_DOCS: readonly DocEntry[] = [
  { id: 'a', title: 'Reply' },
  { id: 'b', title: 'Quote', tone: 'accent' },
  { id: 'c', title: 'Log', closable: false },
]

const INITIAL_STATUS_DOCS: readonly DocEntry[] = [
  { id: 'a', title: 'Reply', closeDisabled: true },
  { id: 'b', title: 'Quote', tone: 'accent' },
  { id: 'c', title: 'Log' },
]

export default function DocumentTabsBench() {
  // 1. Pill strip with `ids`, `onAdd` + shortcut, and caller `onClick` (no `onReselect`).
  const [pillDocs, setPillDocs] = React.useState<readonly DocEntry[]>(INITIAL_PILL_DOCS)
  const [pillValue, setPillValue] = React.useState<string | null>('a')
  const [pillChanges, setPillChanges] = React.useState(0)
  const [ownClicks, setOwnClicks] = React.useState(0)
  const pillSeqRef = React.useRef(3)

  // 2. Attached strip over a paper sheet (default `edge="bottom"`, `surface="paper"`, `flush="first"`).
  const [sheetValue, setSheetValue] = React.useState<string | null>('a')

  // 3. Attached strip under a raised panel (`edge="top"`, `surface="raised"`, `onReselect`, `activation="manual"`).
  const [underDocs, setUnderDocs] = React.useState<readonly DocEntry[]>(INITIAL_UNDER_DOCS)
  const [underValue, setUnderValue] = React.useState<string | null>('a')
  const [underFlush, setUnderFlush] = React.useState<'first' | 'none' | 'chosen'>('first')
  const [underChanges, setUnderChanges] = React.useState(0)
  const [underReselects, setUnderReselects] = React.useState(0)
  const underSeqRef = React.useRef(4)

  // 4. Status dot (`tone="accent"`) and close handling (`closeDisabled`, `×`, Delete, middle-click `auxclick`).
  const [statusDocs, setStatusDocs] = React.useState<readonly DocEntry[]>(INITIAL_STATUS_DOCS)
  const [statusValue, setStatusValue] = React.useState<string | null>('a')
  const [statusCloses, setStatusCloses] = React.useState(0)

  const handlePillChange = React.useCallback((next: string) => {
    setPillValue(next)
    setPillChanges((n) => n + 1)
  }, [])

  const addPillDoc = React.useCallback(() => {
    const num = pillSeqRef.current
    pillSeqRef.current += 1
    const id = `draft-${num}`
    setPillDocs((prev) => [...prev, { id, title: `Draft ${num}` }])
    setPillValue(id)
  }, [])

  const closePillDoc = React.useCallback((id: string) => {
    setPillDocs((prev) => {
      const idx = prev.findIndex((doc) => doc.id === id)
      if (idx === -1) return prev
      const next = prev.filter((doc) => doc.id !== id)
      setPillValue((curr) => (curr === id ? (next[idx]?.id ?? next[idx - 1]?.id ?? null) : curr))
      return next
    })
  }, [])

  const handleUnderChange = React.useCallback((next: string) => {
    setUnderValue(next)
    setUnderChanges((n) => n + 1)
  }, [])

  const handleUnderReselect = React.useCallback((_value: string) => {
    setUnderReselects((n) => n + 1)
    setUnderValue(null)
  }, [])

  const addUnderDoc = React.useCallback(() => {
    const num = underSeqRef.current
    underSeqRef.current += 1
    const id = `u-${num}`
    setUnderDocs((prev) => [...prev, { id, title: `Note ${num}` }])
    setUnderValue(id)
  }, [])

  const closeUnderDoc = React.useCallback((id: string) => {
    setUnderDocs((prev) => {
      const idx = prev.findIndex((doc) => doc.id === id)
      if (idx === -1) return prev
      const next = prev.filter((doc) => doc.id !== id)
      setUnderValue((curr) => (curr === id ? (next[idx]?.id ?? next[idx - 1]?.id ?? null) : curr))
      return next
    })
  }, [])

  const closeStatusDoc = React.useCallback((id: string) => {
    setStatusCloses((n) => n + 1)
    setStatusDocs((prev) => {
      const idx = prev.findIndex((doc) => doc.id === id)
      if (idx === -1) return prev
      const next = prev.filter((doc) => doc.id !== id)
      setStatusValue((curr) => (curr === id ? (next[idx]?.id ?? next[idx - 1]?.id ?? null) : curr))
      return next
    })
  }, [])

  const restoreStatusDocs = React.useCallback(() => {
    setStatusDocs(INITIAL_STATUS_DOCS)
    setStatusValue('a')
  }, [])

  const activePillDoc = pillDocs.find((doc) => doc.id === pillValue) ?? null
  const activeUnderDoc = underDocs.find((doc) => doc.id === underValue) ?? null

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>DocumentTabs bench</Heading>
        <Text variant="muted" data-testid="document-tabs-telemetry">
          pill:{pillValue ?? 'none'} pillChanges:{pillChanges} ownClicks:{ownClicks} sheet:{sheetValue ?? 'none'} under:{underValue ?? 'none'} underChanges:{underChanges} underReselects:{underReselects} flush:{underFlush} status:{statusValue ?? 'none'} statusOpen:{statusDocs.map((d) => d.id).join(',') || 'empty'} statusCloses:{statusCloses}
        </Text>
      </Column>

      {/* 1. Pill appearance (default outside unified shell, even with `edge="top" surface="raised"`), `ids`, `+`, caller `onClick`. */}
      <Column as="section" gap="md" data-testid="pill-strip-section">
        <Heading level={2}>Pill strip with ids and add</Heading>
        <DocumentTabs
          aria-label="Open notes"
          edge="top"
          surface="raised"
          ids={{
            trigger: (id) => `draft-tab-${id}`,
            content: (id) => `draft-panel-${id}`,
          }}
          value={pillValue}
          onValueChange={handlePillChange}
          onAdd={addPillDoc}
          addLabel="New draft"
          addShortcut="N"
        >
          {pillDocs.map((doc) => (
            <DocumentTab
              key={doc.id}
              value={doc.id}
              onClose={() => closePillDoc(doc.id)}
              onClick={() => {
                if (pillValue === doc.id) setOwnClicks((n) => n + 1)
              }}
            >
              {doc.title}
            </DocumentTab>
          ))}
        </DocumentTabs>
        {activePillDoc ? (
          <div
            id={`draft-panel-${activePillDoc.id}`}
            role="tabpanel"
            aria-labelledby={`draft-tab-${activePillDoc.id}`}
            tabIndex={0}
            className={cn('rounded-md bg-paper-2 p-4', FOCUS_RING_INSET)}
          >
            <Text>{activePillDoc.title}</Text>
          </div>
        ) : null}
      </Column>

      <Separator decorative />

      {/* 2. Attached over its paper sheet (default `edge="bottom"`, `surface="paper"`, `flush="first"`), standalone without `ids`. */}
      <Column as="section" gap="md" data-testid="attached-sheet-section">
        <Heading level={2}>Attached over sheet</Heading>
        <div className="flex flex-col rounded-lg bg-paper-2 p-3">
          <DocumentTabs
            aria-label="Sheet tabs"
            appearance="attached"
            value={sheetValue}
            onValueChange={setSheetValue}
          >
            <DocumentTab value="a" onClose={() => {}}>
              Reply
            </DocumentTab>
            <DocumentTab value="b" tone="accent" onClose={() => {}}>
              Quote
            </DocumentTab>
          </DocumentTabs>
          <div
            data-testid="attached-sheet-body"
            className={cn(
              'rounded-lg border border-line bg-paper p-4',
              sheetValue === 'a' && 'rounded-ss-none',
            )}
          >
            <Text variant="muted">
              {sheetValue === 'a'
                ? 'Reply sheet attached directly under the chosen tab.'
                : 'Quote sheet attached directly under the chosen tab.'}
            </Text>
          </div>
        </div>
      </Column>

      <Separator decorative />

      {/* 3. Attached under a raised panel (`edge="top"`, `surface="raised"`), `onReselect`, `activation="manual"`, flush modes. */}
      <Column as="section" gap="md" data-testid="under-panel-section">
        <Heading level={2}>Attached under raised panel</Heading>
        <div
          data-testid="under-panel-sample"
          className="flex h-56 w-full flex-col justify-end rounded-lg bg-paper-2 px-3 pt-3"
        >
          {activeUnderDoc ? (
            <div
              role="tabpanel"
              id={`under-panel-${activeUnderDoc.id}`}
              aria-labelledby={`under-tab-${activeUnderDoc.id}`}
              data-testid="under-panel"
              tabIndex={0}
              className={cn(
                'min-w-0 flex-1 rounded-lg border border-line bg-raised p-4 shadow-md',
                FOCUS_RING_INSET,
                underFlush === 'first' && activeUnderDoc.id === underDocs[0]?.id && 'rounded-es-none',
              )}
            >
              <Text variant="muted">
                {`${activeUnderDoc.title}: the panel and its tab share one raised surface. Press the tab again to put the panel away.`}
              </Text>
            </div>
          ) : null}
          <div className="flex h-12 shrink-0 items-start">
            <DocumentTabs
              aria-label="Open drafts"
              ids={{
                trigger: (id) => `under-tab-${id}`,
                content: (id) => `under-panel-${id}`,
              }}
              value={underValue}
              onValueChange={handleUnderChange}
              onReselect={handleUnderReselect}
              activation="manual"
              appearance="attached"
              edge="top"
              surface="raised"
              flush={underFlush}
              onAdd={addUnderDoc}
              addLabel="New draft"
              addShortcut="N"
            >
              {underDocs.map((doc) => (
                <DocumentTab
                  key={doc.id}
                  value={doc.id}
                  tone={doc.tone}
                  closable={doc.closable}
                  aria-expanded={underValue === doc.id}
                  onClose={doc.closable === false ? undefined : () => closeUnderDoc(doc.id)}
                >
                  {doc.title}
                </DocumentTab>
              ))}
            </DocumentTabs>
          </div>
        </div>
        <Cluster gap="sm" wrap>
          {(['first', 'none', 'chosen'] as const).map((mode) => (
            <Button
              key={mode}
              variant="outline"
              size="sm"
              aria-pressed={underFlush === mode}
              onClick={() => setUnderFlush(mode)}
            >
              {`Flush: ${mode}`}
            </Button>
          ))}
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 4. Status dot (`tone="accent"`), steady truncated label, `closeDisabled` vs `×`, Delete, and middle-click close. */}
      <Column as="section" gap="md" data-testid="status-close-section">
        <Heading level={2}>Status dot and close handling</Heading>
        <DocumentTabs
          aria-label="Status and close tabs"
          value={statusValue}
          onValueChange={setStatusValue}
        >
          {statusDocs.map((doc) => (
            <DocumentTab
              key={doc.id}
              value={doc.id}
              tone={doc.tone}
              closeDisabled={doc.closeDisabled}
              onClose={() => closeStatusDoc(doc.id)}
            >
              {doc.title}
            </DocumentTab>
          ))}
        </DocumentTabs>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={restoreStatusDocs}>
            Restore tabs
          </Button>
        </Cluster>
      </Column>
    </Column>
  )
}
