// Isolated bench for `Sheet*`, `SheetBar`, `SheetBody`, `Dialog drawer`, containing-block isolation,
// shared-element `origin` expansion on `Dialog` and bottom `SheetContent`, and an app's own notice (marked with
// `TOASTS_ATTR`) that stays pressable above a modal sheet.
import * as React from 'react'
import { createPortal } from 'react-dom'
import { TOASTS_ATTR, TOASTS_LAYER } from '../../src'
import { cn } from '../../src/lib/utils'
import {
  Button, Checkbox, Cluster, Column, Heading, Input, Select, Separator, Sheet, SheetBar, SheetBody,
  SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle, Text,
  type SheetCloseReason, type SheetWidth,
} from '../../src/primitives'
import { Dialog, FormField } from '../../src/components'

const STATUS_OPTIONS = [
  { value: 'inbox', label: 'Inbox' },
  { value: 'work', label: 'Work' },
  { value: 'archive', label: 'Archive' },
]

export default function SheetBench() {
  const [rightOpen, setRightOpen] = React.useState(false)
  const [leftOpen, setLeftOpen] = React.useState(false)
  const [bottomOpen, setBottomOpen] = React.useState(false)
  const [sideWidth, setSideWidth] = React.useState<SheetWidth>('sm')
  const [lastReason, setLastReason] = React.useState<SheetCloseReason | 'none'>('none')

  const [status, setStatus] = React.useState('inbox')
  const [outlinedStatus, setOutlinedStatus] = React.useState('inbox')
  const [noteDraft, setNoteDraft] = React.useState('Quarterly review')
  const [savedNote, setSavedNote] = React.useState('Quarterly review')

  const [bodyRefMatched, setBodyRefMatched] = React.useState(false)
  const handleBodyRef = React.useCallback((node: HTMLDivElement | null) => {
    if (node) setBodyRefMatched(node.getAttribute('data-slot') === 'sheet-scroll')
  }, [])

  const [taskDrawerOpen, setTaskDrawerOpen] = React.useState(false)
  const [subtaskChecked, setSubtaskChecked] = React.useState(false)

  const [cleanDialogOpen, setCleanDialogOpen] = React.useState(false)
  const [warningsRead, setWarningsRead] = React.useState(false)

  const [dialogOrigin, setDialogOrigin] = React.useState<HTMLElement | null>(null)
  const [sheetOrigin, setSheetOrigin] = React.useState<HTMLElement | null>(null)

  const [ownNotice, setOwnNotice] = React.useState(false)
  const [noticePresses, setNoticePresses] = React.useState(0)

  const activeSide = rightOpen ? 'right' : leftOpen ? 'left' : bottomOpen ? 'bottom' : 'none'

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Sheet bench</Heading>
        <Text variant="muted" data-testid="sheet-telemetry">
          side:{activeSide} width:{sideWidth} reason:{lastReason} saved:{savedNote} status:{status} warnings:{String(warningsRead)} bodyRef:{String(bodyRefMatched)} notice:{noticePresses}
        </Text>
      </Column>

      {/* Side and bottom sheets with width variants */}
      <Column gap="sm">
        <Heading level={2}>Side and bottom sheets</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" onClick={() => setRightOpen(true)}>
            Open right sheet
          </Button>
          <Button variant="outline" onClick={() => setLeftOpen(true)}>
            Open left sheet
          </Button>
          <Button variant="outline" onClick={() => setBottomOpen(true)}>
            Open bottom sheet
          </Button>
          <Button variant="outline" aria-pressed={ownNotice} onClick={() => setOwnNotice((shown) => !shown)}>
            Own notice
          </Button>
        </Cluster>
        <Cluster gap="sm" wrap>
          {(['sm', 'md', 'lg'] as const).map((w) => (
            <Button
              key={w}
              variant="outline"
              aria-pressed={sideWidth === w}
              onClick={() => setSideWidth(w)}
            >
              Width {w}
            </Button>
          ))}
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Drawer dialog and containing-block checks (legacy field-group.test.tsx parity) */}
      <Column gap="sm">
        <Heading level={2}>Drawer dialog and containing blocks</Heading>
        <Cluster gap="sm" wrap>
          <Button variant="outline" onClick={() => setTaskDrawerOpen(true)}>
            Open task drawer
          </Button>
          <Button variant="outline" onClick={() => setCleanDialogOpen(true)}>
            Open cleaning dialog
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Shared-element origin expansion (legacy interaction.test.tsx parity) */}
      <Column gap="sm">
        <Heading level={2}>Origin expansion</Heading>
        <Cluster gap="sm" wrap>
          <Button
            variant="outline"
            onClick={(event) => setDialogOrigin(event.currentTarget)}
          >
            Open growing dialog
          </Button>
          <Button
            variant="outline"
            onClick={(event) => setSheetOrigin(event.currentTarget)}
          >
            Open growing sheet
          </Button>
        </Cluster>
      </Column>

      {/* Right sheet: SheetBar with quiet edge="start" Select, scrollable SheetBody, pinned SheetFooter */}
      <Sheet
        open={rightOpen}
        onOpenChange={(open, reason) => {
          setRightOpen(open)
          if (!open) setLastReason(reason)
        }}
      >
        <SheetContent side="right" width={sideWidth}>
          <SheetHeader>
            <SheetBar>
              <Select
                aria-label="Status"
                size="sm"
                variant="quiet"
                edge="start"
                options={STATUS_OPTIONS}
                value={status}
                onValueChange={setStatus}
              />
              <SheetTitle>Sheet details</SheetTitle>
            </SheetBar>
            <SheetDescription>Inspect scrollable rows while the header and footer stay pinned.</SheetDescription>
          </SheetHeader>
          <SheetBody ref={handleBodyRef} aria-label="Details">
            <Column gap="md">
              <FormField label="Note">
                <Input value={noteDraft} onChange={(e) => setNoteDraft(e.target.value)} />
              </FormField>
              <FormField label="Outlined status">
                <Select
                  aria-label="Outlined"
                  edge="start"
                  options={STATUS_OPTIONS}
                  value={outlinedStatus}
                  onValueChange={setOutlinedStatus}
                />
              </FormField>
              <Heading size="label">Activity log</Heading>
              {Array.from({ length: 32 }, (_, i) => (
                <Text key={i}>
                  Detail row {i + 1}: verified archive item and checksum record.
                </Text>
              ))}
            </Column>
          </SheetBody>
          <SheetFooter>
            <Cluster gap="sm" justify="end">
              <SheetClose asChild>
                <Button variant="ghost">Cancel</Button>
              </SheetClose>
              <Button
                onClick={() => {
                  setSavedNote(noteDraft)
                  setRightOpen(false)
                  setLastReason('other')
                }}
              >
                Save changes
              </Button>
            </Cluster>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Left sheet */}
      <Sheet
        open={leftOpen}
        onOpenChange={(open, reason) => {
          setLeftOpen(open)
          if (!open) setLastReason(reason)
        }}
      >
        <SheetContent side="left" width={sideWidth}>
          <SheetHeader>
            <SheetBar>
              <SheetTitle>Workspace navigation</SheetTitle>
            </SheetBar>
            <SheetDescription>Opens from the inline-start edge.</SheetDescription>
          </SheetHeader>
          <SheetBody aria-label="Workspace sections">
            <Column gap="sm">
              <Heading size="label">Sections</Heading>
              <Text>Overview, activity stream, and saved views.</Text>
            </Column>
          </SheetBody>
          <SheetFooter>
            <Cluster gap="sm" justify="end">
              <SheetClose asChild>
                <Button variant="outline">Dismiss</Button>
              </SheetClose>
            </Cluster>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Bottom sheet */}
      <Sheet
        open={bottomOpen}
        onOpenChange={(open, reason) => {
          setBottomOpen(open)
          if (!open) setLastReason(reason)
        }}
      >
        <SheetContent side="bottom">
          <SheetHeader>
            <SheetBar>
              <SheetTitle>Quick actions</SheetTitle>
            </SheetBar>
            <SheetDescription>Pick an action for the selected archive.</SheetDescription>
          </SheetHeader>
          <SheetBody aria-label="Quick actions list">
            <Column gap="sm">
              {Array.from({ length: 12 }, (_, i) => (
                <Text key={i}>
                  Action row {i + 1}: duplicate, export, or inspect revision.
                </Text>
              ))}
            </Column>
          </SheetBody>
          <SheetFooter>
            <Cluster gap="sm" justify="end">
              <SheetClose asChild>
                <Button variant="ghost">Cancel</Button>
              </SheetClose>
              <Button onClick={() => { setBottomOpen(false); setLastReason('other') }}>
                Apply action
              </Button>
            </Cluster>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* An app's own notice in the layer of notices: a modal sheet under it must leave it pressable. It is a live
          region (`role="status"`), as a stack of notices is: a modal layer hides from assistive technology everything
          outside itself but live regions. */}
      {ownNotice
        ? createPortal(
            <div {...{ [TOASTS_ATTR]: '' }} role="status" data-testid="own-notice" className={cn('fixed end-4 top-4', TOASTS_LAYER)}>
              <Button variant="outline" size="sm" onClick={() => setNoticePresses((n) => n + 1)}>
                Accept update
              </Button>
            </div>,
            document.body,
          )
        : null}

      {/* Dialog drawer: single close button inside SheetBar + Heading size="label" */}
      <Dialog
        drawer
        open={taskDrawerOpen}
        onOpenChange={setTaskDrawerOpen}
        title="Task details"
        description="Review subtasks and schedule notes."
        footer={
          <>
            <Button variant="ghost" onClick={() => setTaskDrawerOpen(false)}>Cancel</Button>
            <Button onClick={() => setTaskDrawerOpen(false)}>Done</Button>
          </>
        }
      >
        <Column gap="md">
          <Heading size="label">Subtasks</Heading>
          <Checkbox
            label="Verify scroll containing block"
            checked={subtaskChecked}
            onCheckedChange={(checked) => setSubtaskChecked(checked === true)}
          />
          {Array.from({ length: 16 }, (_, i) => (
            <Text key={i}>
              Subtask {i + 1}: confirm release artifact checksum.
            </Text>
          ))}
        </Column>
      </Dialog>

      {/* Dialog + labeled Checkbox containing-block isolation */}
      <Dialog
        open={cleanDialogOpen}
        onOpenChange={setCleanDialogOpen}
        title="Start cleaning?"
        description="Confirm before removing temporary build caches."
        footer={
          <>
            <Button variant="ghost" onClick={() => setCleanDialogOpen(false)}>Cancel</Button>
            <Button onClick={() => setCleanDialogOpen(false)}>Continue</Button>
          </>
        }
      >
        <Column gap="md">
          <Checkbox
            label="I have read the warnings"
            checked={warningsRead}
            onCheckedChange={(checked) => setWarningsRead(checked === true)}
          />
          <Text variant="muted">
            Temporary build artifacts will be regenerated during the next compile.
          </Text>
        </Column>
      </Dialog>

      {/* Origin-expanding Dialog with tint="glass" */}
      <Dialog
        open={dialogOrigin !== null}
        onOpenChange={(open) => {
          if (!open) setDialogOrigin(null)
        }}
        origin={dialogOrigin}
        title="Expanded card"
        animated
        tint="glass"
        footer={<Button onClick={() => setDialogOrigin(null)}>Done</Button>}
      >
        <Text>Dialog body expanded from trigger geometry.</Text>
      </Dialog>

      {/* Origin-expanding bottom Sheet */}
      <Sheet
        open={sheetOrigin !== null}
        onOpenChange={(open) => {
          if (!open) setSheetOrigin(null)
        }}
      >
        <SheetContent side="bottom" origin={sheetOrigin} animated>
          <SheetHeader>
            <SheetBar>
              <SheetTitle>Expanded sheet</SheetTitle>
            </SheetBar>
          </SheetHeader>
          <SheetBody aria-label="Expanded sheet content">
            <Text>Sheet body expanded from trigger geometry.</Text>
          </SheetBody>
        </SheetContent>
      </Sheet>
    </Column>
  )
}
