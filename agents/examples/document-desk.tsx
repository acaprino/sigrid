// Document desk: Search passages locally, verify extracted fields, review suggested edits, mask contact details in plain
// A whole app in the toolkit's frame, written by hand (showcase/written/document-desk.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// text and ask an assistant that acts only when the person allows it, in a chat as wide as the page.
import { useState, type ReactNode } from 'react'
import { useDesktopGuard, useMedia } from '@acaprino/sigrid'
import { Card, Column, Heading, Icon, Text } from '@acaprino/sigrid/primitives'
import { DescriptionList } from '@acaprino/sigrid/components'
import {
  AppShell, BottomTab, BottomTabs, Places, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, ToolbarTab,
  ToolbarTabs, WindowControls,
} from '@acaprino/sigrid/layout'
import {
  Chat, defineChatCard, DocumentAssistant, ExtractionReview, RedactionReview, RevisionReview, type ChatCardProps,
  type ChatCards, type ChatMessage,
} from '@acaprino/sigrid/assemblies'
import { DRAG_REGION, readHost, useWindowControls } from '@acaprino/sigrid/tauri'

type Screen = 'sources' | 'fields' | 'revisions' | 'privacy' | 'assistant'
export const SCREENS: Record<Screen, string> = { sources: 'Sources', fields: 'Fields', revisions: 'Revisions', privacy: 'Privacy', assistant: 'Assistant' }

// A card of this app inside the conversation: it draws the app's own data, never what a model wrote.
type Delivery = { copies: number; printer: string; arrives: string }
function DeliveryCard({ data }: ChatCardProps<Delivery>) {
  return (
    <Card title="Delivery of the copies" level={2}>
      <DescriptionList items={[
        { name: 'Copies', value: String(data.copies) },
        { name: 'Printer', value: data.printer },
        { name: 'Arrives', value: data.arrives },
      ]} />
    </Card>
  )
}
// The cards a turn can hold, by name. Copy takes the words of `copyText`.
const CARDS: ChatCards = {
  delivery: defineChatCard<Delivery>({
    label: 'Delivery of the copies',
    component: DeliveryCard,
    copyText: (note) => `${note.copies} copies from ${note.printer}, ${note.arrives}`,
  }),
}

// A turn of the assistant that waits for an answer: what would change is said before, and nothing changes by itself.
// Its parts stay in this order once it is answered.
const FIRST_TURNS: readonly ChatMessage[] = [
  { id: 'ask', from: 'user', text: 'Move the launch to 16 May' },
  {
    id: 'move',
    from: 'assistant',
    text: '',
    parts: [{
      type: 'text',
      id: 'found',
      text: 'The printer delivers before the new date, so it works.',
    }, {
      type: 'card',
      id: 'delivery',
      card: 'delivery',
      data: { copies: 800, printer: 'Northwind Press', arrives: '14 May' } satisfies Delivery,
    }, {
      type: 'permission',
      id: 'move-date',
      icon: 'date',
      title: 'Move the Night Atlas launch?',
      target: 'Print brief, page 1',
      items: [{ id: 'date', label: 'Launch date', facts: [{ name: 'Now', value: '14 May' }, { name: 'New', value: '16 May, 18:30' }] }],
      note: 'The 12 guests who already answered get the new date by email.',
      allowLabel: 'Move to 16 May',
      denyLabel: 'Keep 14 May',
    }],
  },
]
// Where the app runs: a Tauri window of its own on a computer, or a browser (or a phone, where the system draws the window).
const HOST = readHost()

export function App({ initialScreen = 'sources' }: { initialScreen?: Screen }) {
  const [screen, setScreen] = useState<Screen>(initialScreen)
  const [question, setQuestion] = useState('budget')
  const [selectedSources, setSelectedSources] = useState<string[]>(["0","1"])
  const [sourceResult, setSourceResult] = useState<import('@acaprino/sigrid/assemblies').DocumentResult | null>(null)
  const [extracted, setExtracted] = useState<Readonly<Record<string, import('@acaprino/sigrid/components').ExtractedValue>>>({})
  const [decisions, setDecisions] = useState<Record<string, import('@acaprino/sigrid/assemblies').EditDecision>>({})
  const [redaction, setRedaction] = useState<import('@acaprino/sigrid/assemblies').RedactionDraft>({"text":"Send proof AT-042 to dana@example.org.","terms":["AT-042"],"email":true,"phone":true})
  const [turns, setTurns] = useState<readonly ChatMessage[]>(FIRST_TURNS)
  const [message, setMessage] = useState('')
  const settle = (turn: ChatMessage, permission: string, allowed: boolean) =>
    setTurns((all) => all.map((one) => one.id !== turn.id ? one : {
      ...one,
      parts: one.parts?.map((part) => part.type !== 'permission' || part.id !== permission ? part : {
        ...part, decision: { allowed, text: allowed ? 'Launch moved to 16 May' : 'Launch stays on 14 May' },
      }),
    }))
  // Under this width the frame is laid out as on a phone: the sidebar is a drawer, the tabs are at the foot.
  const narrow = useMedia('(width < 620px)')
  // A window of its own on a computer: the app draws the window's bar, and takes the browser's own keys away.
  const ownWindow = HOST.ownWindow && !narrow
  useDesktopGuard(ownWindow)
  // The window's three buttons, wired to the Tauri window; in a browser they do nothing and are not drawn.
  const windowControls = useWindowControls({ enabled: ownWindow })
  const go = (next: Screen) => {
    setScreen(next)
  }

  const content: Record<Screen, ReactNode> = {
    sources: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading size="page">Search the print brief</Heading>
        <DocumentAssistant
          sources={[
            { id: '0', title: 'Print estimate', text: 'The first edition of Night Atlas contains 800 copies. The print budget is €4,800.' },
            { id: '1', title: 'Delivery note', text: 'The shipping budget is €320. Deliver by 14 May.' },
          ]}
          draft={question}
          onDraftChange={setQuestion}
          selectedIds={selectedSources}
          onSelectedIdsChange={setSelectedSources}
          result={sourceResult}
          onResultChange={setSourceResult}
        />
      </Column>
    ),
    fields: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading size="page">Check the estimate</Heading>
        <ExtractionReview
          value={extracted}
          onChange={setExtracted}
          fields={[
            { id: 'copies', label: 'Copies', value: '800', source: { id: 'copies', title: 'Copies', text: 'The first edition of Night Atlas contains 800 copies. The print budget is €4,800.' } },
            { id: 'budget', label: 'Budget', value: '€4,800', source: { id: 'budget', title: 'Budget', text: 'The first edition of Night Atlas contains 800 copies. The print budget is €4,800.' } },
          ]}
        />
      </Column>
    ),
    revisions: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading size="page">Review the invitation</Heading>
        <RevisionReview
          original={"The launch is on 14 May.\n\nCome early."}
          edits={[
            { id: '0', start: 0, before: 'The launch is on 14 May.', after: 'The launch is on 16 May.' },
            { id: '1', start: 26, before: 'Come early.', after: 'Doors open at 18:30.' },
          ]}
          decisions={decisions}
          onDecisionsChange={setDecisions}
        />
      </Column>
    ),
    privacy: (
      <Column gap="lg" pad="lg" width="prose">
        <Heading size="page">Mask contact details</Heading>
        <RedactionReview value={redaction} onValueChange={setRedaction} />
      </Column>
    ),
    // `Column width="page" pad="lg"` is the column `Chat` keeps its messages and its field in: the heading lines up with both.
    assistant: (
      <Column fill gap="xs">
        <Column width="page" pad="lg" gap="xs">
          <Heading size="page">Ask about the launch</Heading>
          <Text variant="muted">Reads the print brief and the delivery note.</Text>
        </Column>
        <Chat
          label="Launch assistant"
          messages={turns}
          cards={CARDS}
          draft={message}
          onDraftChange={setMessage}
          // An app sends the text to its model here; this example has none, and says so.
          onSend={(text) => setTurns((all) => [
            ...all,
            { id: `ask-${all.length}`, from: 'user', text },
            { id: `answer-${all.length}`, from: 'assistant', text: 'This example has no model behind it. Connect yours in `onSend`.' },
          ])}
          onAllowPermission={(turn, asked) => settle(turn, asked.id, true)}
          onDenyPermission={(turn, asked) => settle(turn, asked.id, false)}
          placeholder="Ask, or say what to change"
          maxLength={4000}
        />
        <Column pad="sm" align="center">
          <Text variant="caption">Nothing changes until you allow it.</Text>
        </Column>
      </Column>
    ),
  }

  return (
    <AppShell
      desktop={ownWindow}
      contentLabel={SCREENS[screen]}
      titleBar={
        <TitleBar
          dragProps={ownWindow ? DRAG_REGION : undefined}
          windowControls={ownWindow ? <WindowControls {...windowControls} /> : undefined}
        >
          <Toolbar aria-label="Document desk"><ToolbarBrand name="Document desk" /><ToolbarSpacer /></Toolbar>
        </TitleBar>
      }
      tabs={
        !narrow ? (
          <Toolbar aria-label="Views">
            <ToolbarTabs aria-label="Views" value={screen} onValueChange={(next) => go(next as Screen)}>
              <ToolbarTab value="sources">Sources</ToolbarTab>
              <ToolbarTab value="fields">Fields</ToolbarTab>
              <ToolbarTab value="revisions">Revisions</ToolbarTab>
              <ToolbarTab value="privacy">Privacy</ToolbarTab>
              <ToolbarTab value="assistant">Assistant</ToolbarTab>
            </ToolbarTabs>
          </Toolbar>
        ) : undefined
      }
      bottomBar={
        narrow ? (
          <BottomTabs aria-label="Views" value={screen} onValueChange={(next) => go(next as Screen)}>
            <BottomTab value="sources" icon={<Icon name="library" />}>Sources</BottomTab>
            <BottomTab value="fields" icon={<Icon name="clipboardList" />}>Fields</BottomTab>
            <BottomTab value="revisions" icon={<Icon name="rename" />}>Revisions</BottomTab>
            <BottomTab value="privacy" icon={<Icon name="lock" />}>Privacy</BottomTab>
            <BottomTab value="assistant" icon={<Icon name="ai" />}>Assistant</BottomTab>
          </BottomTabs>
        ) : undefined
      }
    >
      <Places current={screen} screens={content} />
    </AppShell>
  )
}
