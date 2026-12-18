// Isolated bench for `CommandPalette`, `CommandMenubar`, `CommandToolbarItems`, `KeyHints`, `CommandsProvider`,
// `useCommand`, `useCommandPalette`, `useCommandKey`, and `useInteractionUndo`.
// Covers registry-driven menus/toolbar/hints/palette (`Mod+K`), nested command pages with breadcrumbs & Backspace/Escape,
// recents, deep fuzzy search highlights, link rows, delete tone, async row progress/refusal/rejection/reopen,
// field vs checkbox key guards, sync throw handling, and LIFO async undo retry & eviction.
import * as React from 'react'
import {
  Button,
  Checkbox,
  Cluster,
  Column,
  Count,
  Heading,
  Icon,
  Input,
  Separator,
  Text,
} from '../../src/primitives'
import { Toolbar } from '../../src/layout'
import {
  CommandMenubar,
  CommandPalette,
  CommandToolbarItems,
  CommandsProvider,
  KeyHints,
  PALETTE_COMMAND,
  useCommand,
  useCommandKey,
  useCommandPalette,
  useInteractionUndo,
  type Command,
  type CommandMenu,
  type CommandToolbarNode,
  type UndoEntry,
} from '../../src/assemblies'

type Deferred<T = void | boolean> = {
  resolve: (value: T) => void
  reject: (reason?: unknown) => void
}

type DensityChoice = 'compact' | 'regular' | 'spacious'
type AsyncOutcome = 'resolve' | 'false' | 'reject'

const MENUBAR_MENUS: readonly CommandMenu[] = [
  {
    id: 'file',
    label: 'File',
    items: [
      { kind: 'command', id: 'doc.sync' },
      { kind: 'command', id: 'doc.archive' },
      { kind: 'separator' },
      { kind: 'command', id: 'item.delete' },
      { kind: 'command', id: 'missing.undeclared' },
    ],
  },
  {
    id: 'view',
    label: 'View',
    items: [
      { kind: 'checkbox', id: 'view.grid' },
      { kind: 'separator' },
      {
        kind: 'choice',
        label: 'Density',
        ids: ['density.compact', 'density.regular', 'density.spacious'],
      },
    ],
  },
]

const TOOLBAR_ITEMS: readonly CommandToolbarNode[] = [
  { kind: 'command', id: 'doc.sync', label: 'Sync' },
  { kind: 'command', id: 'doc.archive', label: 'Archive' },
  { kind: 'separator' },
  { kind: 'toggle', id: 'view.grid', label: 'Grid' },
  { kind: 'command', id: 'item.delete', label: 'Delete' },
  { kind: 'command', id: 'missing.undeclared', label: 'Hidden' },
]

const KEY_HINT_IDS = [
  PALETTE_COMMAND,
  'doc.sync',
  'doc.archive',
  'view.grid',
  { keys: 'F6', label: 'Next region' },
] as const

const DEFAULT_NESTED_RECENT = ['move.archive'] as const

function CommandWorkspace() {
  const { open: registryOpen, setOpen: setRegistryOpen } = useCommandPalette()

  // Registry command state
  const [syncCalls, setSyncCalls] = React.useState(0)
  const [syncPending, setSyncPending] = React.useState(false)
  const syncDeferredRef = React.useRef<Deferred | null>(null)

  const [canArchive, setCanArchive] = React.useState(true)
  const [archiveCount, setArchiveCount] = React.useState(0)
  const [undoCalls, setUndoCalls] = React.useState(0)
  const [undoPending, setUndoPending] = React.useState(false)
  const undoDeferredRef = React.useRef<Deferred | null>(null)

  const [showGrid, setShowGrid] = React.useState(false)
  const [density, setDensity] = React.useState<DensityChoice>('regular')
  const [canDelete, setCanDelete] = React.useState(true)
  const [deleteCount, setDeleteCount] = React.useState(0)
  const [docsCount, setDocsCount] = React.useState(0)
  const [brokenCalls, setBrokenCalls] = React.useState(0)

  // Field vs checkbox key guard targets
  const [fieldText, setFieldText] = React.useState('')
  const [pickChecked, setPickChecked] = React.useState(false)

  // `useInteractionUndo` state
  const [offer, setOffer] = React.useState<UndoEntry | undefined>(undefined)
  const [undoFailed, setUndoFailed] = React.useState(false)
  const [consumedCount, setConsumedCount] = React.useState(0)

  const { count: undoCount, undoLast, clear: clearUndo } = useInteractionUndo({
    onOffer: (entry) => {
      setOffer(entry)
      setUndoFailed(false)
    },
    onConsumed: (entry) => {
      setConsumedCount((n) => n + 1)
      setOffer((prev) => (prev?.id === entry.id ? undefined : prev))
      setUndoFailed(false)
    },
    onFailed: () => {
      setUndoFailed(true)
    },
  })

  // Explicit nested-pages `CommandPalette` state (opened via button or `useCommandKey` `Mod+J`)
  const [nestedOpen, setNestedOpen] = React.useState(false)
  const [nestedSelected, setNestedSelected] = React.useState<readonly string[]>([])
  const [nestedAsyncCalls, setNestedAsyncCalls] = React.useState(0)
  const nestedDeferredRef = React.useRef<Deferred | null>(null)

  useCommandKey(() => setNestedOpen(true), 'j')

  const settleDeferred = React.useCallback(
    (ref: React.RefObject<Deferred | null>, outcome: AsyncOutcome, reason: string) => {
      const current = ref.current
      if (!current) return
      ref.current = null
      if (outcome === 'resolve') current.resolve(undefined)
      else if (outcome === 'false') current.resolve(false)
      else current.reject(new Error(reason))
    },
    [],
  )

  React.useEffect(() => {
    const onPaletteAsync = (event: Event) => {
      const outcome = (event as CustomEvent<AsyncOutcome>).detail
      if (outcome === 'resolve' || outcome === 'false' || outcome === 'reject') {
        settleDeferred(nestedDeferredRef, outcome, 'offline')
      }
    }
    window.addEventListener('bench:palette-async', onPaletteAsync)
    return () => window.removeEventListener('bench:palette-async', onPaletteAsync)
  }, [settleDeferred])

  useCommand({
    id: 'doc.sync',
    label: 'Sync document',
    group: 'Actions',
    keys: 'r',
    cue: 'sync-count',
    icon: <Icon name="refresh" />,
    run: () => {
      setSyncCalls((n) => n + 1)
      setSyncPending(true)
      return new Promise<void | boolean>((resolve, reject) => {
        syncDeferredRef.current = { resolve, reject }
      }).finally(() => {
        syncDeferredRef.current = null
        setSyncPending(false)
      })
    },
  })

  useCommand({
    id: 'doc.archive',
    label: 'Archive item',
    group: 'Actions',
    keys: 'x',
    icon: <Icon name="archive" />,
    when: canArchive,
    undo: {
      label: 'Archived item',
      run: () => {
        setUndoCalls((n) => n + 1)
        setUndoPending(true)
        return new Promise<void | boolean>((resolve, reject) => {
          undoDeferredRef.current = { resolve, reject }
        }).finally(() => {
          undoDeferredRef.current = null
          setUndoPending(false)
        })
      },
    },
    run: () => {
      setArchiveCount((n) => n + 1)
    },
  })

  useCommand({
    id: 'doc.broken',
    label: 'Broken action',
    group: 'Actions',
    keys: 'b',
    icon: <Icon name="alert" />,
    run: () => {
      setBrokenCalls((n) => n + 1)
      throw new Error('cannot archive')
    },
  })

  useCommand({
    id: 'view.grid',
    label: 'Show grid',
    group: 'View',
    keys: 'g',
    icon: <Icon name="layout" />,
    checked: showGrid,
    run: () => setShowGrid((prev) => !prev),
  })

  useCommand({
    id: 'density.compact',
    label: 'Compact',
    group: 'Density',
    checked: density === 'compact',
    run: () => setDensity('compact'),
  })

  useCommand({
    id: 'density.regular',
    label: 'Regular',
    group: 'Density',
    checked: density === 'regular',
    run: () => setDensity('regular'),
  })

  useCommand({
    id: 'density.spacious',
    label: 'Spacious',
    group: 'Density',
    checked: density === 'spacious',
    run: () => setDensity('spacious'),
  })

  useCommand({
    id: 'doc.docs',
    label: 'Workspace docs',
    group: 'Links',
    href: '#workspace-docs',
    icon: <Icon name="file" />,
    run: () => setDocsCount((n) => n + 1),
  })

  useCommand({
    id: 'item.delete',
    label: 'Delete item',
    group: 'Danger',
    tone: 'delete',
    icon: <Icon name="delete" />,
    when: canDelete,
    run: () => setDeleteCount((n) => n + 1),
  })

  const nestedCommands = React.useMemo<readonly Command[]>(
    () => [
      {
        id: 'new',
        group: 'Actions',
        label: 'New document',
        shortcut: 'Ctrl N',
        icon: <Icon name="plus" />,
        onSelect: () => setNestedSelected((prev) => [...prev, 'new']),
      },
      {
        id: 'move',
        group: 'Actions',
        label: 'Move to…',
        placeholder: 'Move to which folder?',
        icon: <Icon name="folder" />,
        children: [
          {
            id: 'move.inbox',
            label: 'Inbox',
            icon: <Icon name="inbox" />,
            onSelect: () => setNestedSelected((prev) => [...prev, 'move.inbox']),
          },
          {
            id: 'move.archive',
            label: 'Archive',
            icon: <Icon name="archive" />,
            onSelect: () => setNestedSelected((prev) => [...prev, 'move.archive']),
          },
          {
            id: 'move.team',
            label: 'Team folders',
            icon: <Icon name="folder" />,
            children: [
              {
                id: 'move.team.design',
                label: 'Design',
                onSelect: () => setNestedSelected((prev) => [...prev, 'move.team.design']),
              },
            ],
          },
        ],
      },
      {
        id: 'sync',
        group: 'Actions',
        label: 'Sync workspace',
        icon: <Icon name="refresh" />,
        onSelect: () => {
          setNestedAsyncCalls((n) => n + 1)
          return new Promise<void | boolean>((resolve, reject) => {
            nestedDeferredRef.current = { resolve, reject }
          })
        },
      },
      {
        id: 'docs',
        group: 'Links',
        label: 'Documentation',
        href: '/docs',
        icon: <Icon name="file" />,
        onSelect: () => setNestedSelected((prev) => [...prev, 'docs']),
      },
      {
        id: 'graph',
        group: 'Components',
        label: 'GraphCanvas',
        keywords: 'nodes edges',
        icon: <Icon name="graph" />,
        onSelect: () => setNestedSelected((prev) => [...prev, 'graph']),
      },
      {
        id: 'purge',
        group: 'Danger',
        label: 'Purge cache',
        destructive: true,
        icon: <Icon name="delete" />,
        onSelect: () => setNestedSelected((prev) => [...prev, 'purge']),
      },
    ],
    [],
  )

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Command palette bench</Heading>
        <Text variant="muted" data-testid="command-palette-telemetry">
          {`regOpen:${String(registryOpen)} sync:${syncCalls}:${String(syncPending)} archive:${archiveCount} grid:${String(showGrid)} density:${density} delete:${deleteCount} docs:${docsCount} broken:${brokenCalls} undoCount:${undoCount} undoCalls:${undoCalls} consumed:${consumedCount} undoFailed:${String(undoFailed)} nestedOpen:${String(nestedOpen)} nestedAsync:${nestedAsyncCalls} nested:${nestedSelected.length ? nestedSelected.join(',') : 'none'}`}
        </Text>
      </Column>

      {/* 1. Registry-bound CommandMenubar, CommandToolbarItems, KeyHints & useCommandPalette trigger */}
      <Column as="section" gap="md" data-testid="command-bar-section">
        <Heading level={2}>Registry menus, toolbar and key hints</Heading>
        <CommandMenubar aria-label="Workspace commands menu" menus={MENUBAR_MENUS} />
        <Toolbar aria-label="Workspace command bar" wrap>
          <CommandToolbarItems items={TOOLBAR_ITEMS} />
        </Toolbar>
        <Cluster gap="sm" align="center" wrap>
          <Text variant="note">Sync cue</Text>
          <Count value={syncCalls} cue="sync-count" />
          <Button variant="outline" size="sm" onClick={() => setRegistryOpen(true)}>
            Open registry palette
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={!canArchive}
            onClick={() => setCanArchive((v) => !v)}
          >
            {canArchive ? 'Disable archive' : 'Enable archive'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={!canDelete}
            onClick={() => setCanDelete((v) => !v)}
          >
            {canDelete ? 'Disable delete' : 'Enable delete'}
          </Button>
        </Cluster>
        <KeyHints aria-label="Active shortcuts" ids={KEY_HINT_IDS} />
      </Column>

      <Separator decorative />

      {/* 2. Async commands, field vs control key guards, and useInteractionUndo retry/eviction */}
      <Column as="section" gap="md" data-testid="command-undo-section">
        <Heading level={2}>Async commands and undo stack</Heading>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            size="sm"
            disabled={!syncPending}
            onClick={() => settleDeferred(syncDeferredRef, 'resolve', 'network down')}
          >
            Resolve sync
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!syncPending}
            onClick={() => settleDeferred(syncDeferredRef, 'false', 'network down')}
          >
            Refuse sync
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!syncPending}
            onClick={() => settleDeferred(syncDeferredRef, 'reject', 'network down')}
          >
            Reject sync
          </Button>
        </Cluster>

        <Cluster gap="md" align="center" wrap>
          <Input
            aria-label="Name"
            placeholder="Typing x or z stays here"
            short="md"
            value={fieldText}
            onChange={(event) => setFieldText(event.target.value)}
          />
          <Checkbox
            label="Pick"
            checked={pickChecked}
            onCheckedChange={(checked) => setPickChecked(checked === true)}
          />
        </Cluster>

        <Cluster gap="sm" align="center" wrap>
          <Button variant="outline" size="sm" onClick={() => undoLast()}>
            Undo last
          </Button>
          <Button variant="outline" size="sm" onClick={clearUndo}>
            Clear undo
          </Button>
          {offer ? (
            <Button variant="outline" size="sm" onClick={offer.undo}>
              {undoFailed ? 'Try undo again' : 'Undo'}
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            disabled={!undoPending}
            onClick={() => settleDeferred(undoDeferredRef, 'resolve', 'restore failed')}
          >
            Resolve undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!undoPending}
            onClick={() => settleDeferred(undoDeferredRef, 'false', 'restore failed')}
          >
            Refuse undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={!undoPending}
            onClick={() => settleDeferred(undoDeferredRef, 'reject', 'restore failed')}
          >
            Reject undo
          </Button>
        </Cluster>
        {undoFailed ? (
          <Text as="p" role="alert" tone="danger">
            Could not undo
          </Text>
        ) : null}
      </Column>

      <Separator decorative />

      {/* 3. Explicit nested-pages CommandPalette (recents, fuzzy highlights, async progress, delete tone, Mod+J) */}
      <Column as="section" gap="md" data-testid="nested-palette-section">
        <Heading level={2}>Nested command palette</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button variant="outline" size="sm" onClick={() => setNestedOpen(true)}>
            Open nested palette
          </Button>
          <Text variant="note">Press Ctrl+K for registry palette or Ctrl+J for nested palette.</Text>
        </Cluster>
      </Column>

      {/* Registry-driven CommandPalette (bound to CommandsProvider open state + declared commands) */}
      <CommandPalette />

      {/* Explicit-commands CommandPalette (nested pages, recents, deep fuzzy search, async row) */}
      <CommandPalette
        open={nestedOpen}
        onOpenChange={setNestedOpen}
        commands={nestedCommands}
        defaultRecent={DEFAULT_NESTED_RECENT}
      />
    </Column>
  )
}

export default function CommandPaletteBench() {
  return (
    <CommandsProvider>
      <CommandWorkspace />
    </CommandsProvider>
  )
}
