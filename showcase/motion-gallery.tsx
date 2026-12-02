// The motion pages of the showcase (owner, 2026-12-02): the navigations that move (tabs, the pages of a path, drawers,
// and where the sidebar and the inspector are shown) and the person's own choice of motion (`MotionChoice`), live. How
// each part moves is seen on the part's own page: the movements are the toolkit's, not a gallery of their own.
import * as React from 'react'
import { Button, Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, Tabs, TabsContent, TabsList, TabsTrigger } from '../src/primitives'
import { MotionChoice, type KeptMotion } from '../src/assemblies'
import { NavPages, type NavPage } from '../src/layout'
import { Row, Section, See } from './parts'
import { MOTION_TEXT } from './motion-text'

// --- Navigation. ---

function TabsDemo({ animated }: { animated: boolean }) {
  const [tab, setTab] = React.useState('inbox')
  return (
    <Tabs value={tab} onValueChange={setTab} animated={animated} className="w-80">
      <TabsList aria-label="Mailboxes">
        <TabsTrigger value="inbox">Inbox</TabsTrigger>
        <TabsTrigger value="sent">Sent</TabsTrigger>
        <TabsTrigger value="archive">Archive</TabsTrigger>
      </TabsList>
      {(['inbox', 'sent', 'archive'] as const).map((name) => (
        <TabsContent key={name} value={name}>
          <p className="text-sm text-ink-soft">The {name} panel comes from the side of the tab pressed.</p>
        </TabsContent>
      ))}
    </Tabs>
  )
}

function PagesDemo() {
  const [stack, setStack] = React.useState<readonly NavPage[]>([{ id: 'settings', title: 'Settings' }])
  const deeper = (page: NavPage) => setStack((now) => [...now, page])
  return (
    <div className="h-56 w-full max-w-sm overflow-hidden rounded-lg border border-line bg-paper">
      <NavPages pages={stack} onBack={(to) => setStack((now) => now.slice(0, now.findIndex((page) => page.id === to.id) + 1))}>
        {stack.length === 1 ? (
          <Button variant="outline" onClick={() => deeper({ id: 'account', title: 'Account' })}>
            Account
          </Button>
        ) : stack.length === 2 ? (
          <Button variant="outline" onClick={() => deeper({ id: 'password', title: 'Password' })}>
            Password
          </Button>
        ) : (
          <p className="text-sm text-ink-soft">The way back leaves to the start, the way forward came from the end.</p>
        )}
      </NavPages>
    </div>
  )
}

function DrawerDemo({ animated }: { animated: boolean }) {
  // The side stays what it was while the drawer leaves: changing it on the way out would send it to another edge.
  const [side, setSide] = React.useState<'left' | 'right' | 'bottom'>('left')
  const [open, setOpen] = React.useState(false)
  return (
    <>
      {(['left', 'right', 'bottom'] as const).map((name) => (
        <Button
          key={name}
          variant="outline"
          onClick={() => {
            setSide(name)
            setOpen(true)
          }}
        >
          A drawer from the {name}
        </Button>
      ))}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={side} animated={animated}>
          <SheetHeader>
            <SheetTitle>A drawer</SheetTitle>
            <SheetDescription>It comes from its edge in 320 ms and goes back to it in 150.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </>
  )
}

/** The navigations that move: tabs, the pages of a path, drawers, and where the sidebar and the inspector are shown. */
export function MotionNavigation({ animated }: { animated: boolean }) {
  return (
    <Section
      id="motion-navigation"
      title="Moving around"
      note="Each navigation keeps one direction: forward and a tab to the right come from the end, back and a tab to the left from the start (and the reverse where the page is written from the right). The panel of a tab is still by default, since it is changed from the keyboard many times a day: turn it on in Look, under Motion, each movement."
    >
      <Row label="tabs">
        <TabsDemo animated={animated} />
      </Row>
      <Row label="pages of a path">
        <PagesDemo />
      </Row>
      <Row label="drawers">
        <DrawerDemo animated={animated} />
      </Row>
      <Row label="sidebar and inspector">
        <span className="text-sm text-ink-soft">
          The sidebar and its groups are in <See view="components" id="motion-open">What opens in place</See>. The inspector is the Look panel of this page: open it from the bar and shut it again.
        </span>
      </Row>
    </Section>
  )
}

// --- The person's own choice. ---

/** What a person can change, as `MotionChoice` draws it for an app: a switch, three presets, the curve, the pace and each movement. */
export function MotionSettingsSection({ kept, onChange }: { kept: KeptMotion; onChange: (next: Partial<KeptMotion>) => void }) {
  return (
    <Section
      id="motion-settings"
      title="Settings: how it moves"
      note="The same choice every app of the suite offers, one place for all of it (MotionChoice, kept with useKeptMotion and put on the page with applyKeptMotion; the presets are also in the palette, with useMotionCommands). It is live here: every part of this showcase follows it."
    >
      <div className="w-full max-w-xl">
        <MotionChoice value={kept} onChange={onChange} text={MOTION_TEXT} />
      </div>
    </Section>
  )
}
