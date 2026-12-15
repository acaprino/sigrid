// Isolated bench for `Dialog` and `DialogRoot` (modal focus trap & restore, drawer mode, long scrolling body + title drag
// & clamping, width md/lg/xl adaptation, non-modal dialog, scoped dark rounded theme with nested SearchableSelect,
// and closing content snapshot retention during exit animation).
import * as React from 'react'
import { BASE_THEME, applyTheme } from '../../src/index'
import {
  Button, Cluster, Column, DialogClose, DialogContent, DialogRoot, DialogTitle, DialogTrigger, Heading, Input,
  Separator, Text,
} from '../../src/primitives'
import { Dialog, FormField, SearchableSelect } from '../../src/components'

const PROJECTS = [
  { value: 'archive', label: 'Archive' },
  { value: 'contracts', label: 'Contracts' },
  { value: 'invoices', label: 'Invoices' },
]

function ScopedThemeDialog() {
  const scope = React.useRef<HTMLDivElement>(null)
  const [project, setProject] = React.useState<string | null>(null)
  React.useLayoutEffect(() => {
    if (scope.current) {
      applyTheme(scope.current, { theme: { ...BASE_THEME, shape: 'round' }, scheme: 'dark' })
    }
  }, [])
  return (
    <div ref={scope} data-testid="scoped-dark-host" className="rounded-lg bg-paper p-3 text-ink">
      <DialogRoot>
        <DialogTrigger asChild>
          <Button variant="outline">Assign to project</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogTitle>Project assignment</DialogTitle>
          <SearchableSelect
            aria-label="Project"
            options={PROJECTS}
            value={project}
            onValueChange={setProject}
          />
        </DialogContent>
      </DialogRoot>
    </div>
  )
}

export default function DialogBench() {
  const [renameOpen, setRenameOpen] = React.useState(false)
  const [folderName, setFolderName] = React.useState('Contracts')
  const [savedName, setSavedName] = React.useState('Contracts')

  const restoreTarget = React.useRef<HTMLButtonElement>(null)
  const [restoreOpen, setRestoreOpen] = React.useState(false)

  const [drawerOpen, setDrawerOpen] = React.useState(false)
  const [drawerNote, setDrawerNote] = React.useState('Draft note')

  const [longOpen, setLongOpen] = React.useState(false)

  const [wideOpen, setWideOpen] = React.useState<'md' | 'lg' | 'xl' | null>(null)
  const [folderSearch, setFolderSearch] = React.useState('')

  const [ready, setReady] = React.useState(false)

  const [snapshotOpen, setSnapshotOpen] = React.useState(false)
  const [snapshotPayload, setSnapshotPayload] = React.useState<{ title: string; body: string } | null>(null)

  const openSnapshot = () => {
    setSnapshotPayload({ title: 'Welcome tour', body: 'Tour step body' })
    setSnapshotOpen(true)
  }

  const closeAndClearSnapshot = () => {
    setSnapshotPayload(null)
    setSnapshotOpen(false)
  }

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Dialog bench</Heading>
        <Text variant="muted" data-testid="dialog-telemetry">
          saved:{savedName} drawerNote:{drawerNote} ready:{String(ready)} search:{folderSearch || 'empty'}
        </Text>
      </Column>

      {/* Modal, restoreFocusTo, drawer, long scrollable/draggable, wide xl */}
      <Column gap="sm">
        <Heading level={2}>Modal and drawer flows</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" onClick={() => setRenameOpen(true)}>
            Rename folder
          </Button>
          <Button variant="outline" onClick={() => setRestoreOpen(true)}>
            Open custom restore
          </Button>
          <Button ref={restoreTarget} variant="ghost">
            Custom restore target
          </Button>
          <Button variant="outline" onClick={() => setDrawerOpen(true)}>
            Open drawer dialog
          </Button>
          <Button variant="outline" onClick={() => setLongOpen(true)}>
            Dialog with a long message
          </Button>
          <Button variant="outline" onClick={() => setWideOpen('xl')}>
            Dialog xl
          </Button>
          <Button variant="outline" onClick={openSnapshot}>
            Open snapshot dialog
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Non-modal DialogRoot */}
      <Column gap="sm">
        <Heading level={2}>Non-modal dialog</Heading>
        <Cluster gap="sm" wrap>
          <DialogRoot modal={false}>
            <DialogTrigger asChild>
              <Button variant="outline">Open a non-modal dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>Folder information</DialogTitle>
              <Text variant="muted">Keep this open while you mark the folder ready.</Text>
              <DialogClose asChild>
                <Button variant="outline">Done</Button>
              </DialogClose>
            </DialogContent>
          </DialogRoot>
          <Button variant="ghost" aria-pressed={ready} onClick={() => setReady((v) => !v)}>
            Mark folder ready
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Scoped dark rounded theme + nested SearchableSelect */}
      <Column gap="sm">
        <Heading level={2}>Scoped theme and nested picker</Heading>
        <ScopedThemeDialog />
      </Column>

      {/* Modal: Rename folder */}
      <Dialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        title="Rename the folder"
        description="Give the shared folder a clear name."
        footer={
          <>
            <Button variant="ghost" onClick={() => setRenameOpen(false)}>Cancel</Button>
            <Button
              onClick={() => {
                setSavedName(folderName)
                setRenameOpen(false)
              }}
            >
              Rename
            </Button>
          </>
        }
      >
        <FormField label="Name">
          <Input value={folderName} onChange={(e) => setFolderName(e.target.value)} autoFocus />
        </FormField>
      </Dialog>

      {/* Modal: explicit restoreFocusTo */}
      <Dialog
        open={restoreOpen}
        onOpenChange={setRestoreOpen}
        title="Confirm target focus"
        restoreFocusTo={restoreTarget}
        footer={<Button onClick={() => setRestoreOpen(false)}>Confirm</Button>}
      >
        <Text>Closing moves focus to the custom restore target button.</Text>
      </Dialog>

      {/* Drawer mode Dialog */}
      <Dialog
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        drawer
        title="Folder details"
        description="Inspect metadata and notes."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button onClick={() => setDrawerOpen(false)}>Save details</Button>
          </>
        }
      >
        <Column gap="md">
          <FormField label="Notes">
            <Input value={drawerNote} onChange={(e) => setDrawerNote(e.target.value)} />
          </FormField>
          {Array.from({ length: 12 }, (_, i) => (
            <Text key={i}>Drawer entry {i + 1}: synced archive metadata line.</Text>
          ))}
        </Column>
      </Dialog>

      {/* Long scrolling movable Dialog */}
      <Dialog
        open={longOpen}
        onOpenChange={setLongOpen}
        title="Replace the synced folder?"
        description="The folder on this computer and the one on the server have changed since they were last compared."
        footer={
          <>
            <Button variant="ghost" onClick={() => setLongOpen(false)}>Keep both</Button>
            <Button onClick={() => setLongOpen(false)}>Replace</Button>
          </>
        }
      >
        {Array.from({ length: 16 }, (_, i) => (
          <Text key={i}>
            Change {i + 1}: Updated architectural drawing revision and verified checksum.
          </Text>
        ))}
      </Dialog>

      {/* Width XL Dialog */}
      <Dialog
        open={wideOpen !== null}
        onOpenChange={(open) => {
          if (!open) setWideOpen(null)
        }}
        width={wideOpen ?? 'xl'}
        title="Choose a folder"
        footer={<Button onClick={() => setWideOpen(null)}>Done</Button>}
      >
        <FormField label="Search folders">
          <Input value={folderSearch} onChange={(e) => setFolderSearch(e.target.value)} />
        </FormField>
      </Dialog>

      {/* Closing content snapshot Dialog */}
      <Dialog
        open={snapshotOpen}
        onOpenChange={setSnapshotOpen}
        title={snapshotPayload?.title ?? ''}
        description={snapshotPayload ? 'Quick walkthrough' : undefined}
        footer={
          snapshotPayload ? (
            <Button onClick={closeAndClearSnapshot}>Close and clear</Button>
          ) : null
        }
      >
        {snapshotPayload ? <Text>{snapshotPayload.body}</Text> : null}
      </Dialog>
    </Column>
  )
}
