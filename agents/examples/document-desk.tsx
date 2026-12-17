// Document desk: Search passages locally, verify extracted fields, review suggested edits and mask contact details in plain text.
// A whole app in the toolkit's frame, written by the app editor of the showcase (scripts/agents.mjs). It is `src/App.tsx`
// of the project the editor exports; where it runs and its window come from `@acaprino/sigrid/tauri`.
// Document desk: made with the Sigrid app editor. Every part is the toolkit's own; change anything.
import { useState, type ReactNode } from 'react'
import { useDesktopGuard, useMedia } from '@acaprino/sigrid'
import { Column, Heading, Icon } from '@acaprino/sigrid/primitives'
import {
  AppShell, BottomTab, BottomTabs, Places, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, ToolbarTab,
  ToolbarTabs, WindowControls,
} from '@acaprino/sigrid/layout'
import {
  DocumentAssistant, ExtractionReview, RedactionReview, RevisionReview,
} from '@acaprino/sigrid/assemblies'
import { DRAG_REGION, readHost, useWindowControls } from '@acaprino/sigrid/tauri'

type Screen = 'sources' | 'fields' | 'revisions' | 'privacy'
const SCREENS: Record<Screen, string> = { sources: 'Sources', fields: 'Fields', revisions: 'Revisions', privacy: 'Privacy' }
// Where the app runs: a Tauri window of its own on a computer, or a browser (or a phone, where the system draws the window).
const HOST = readHost()

export function App() {
  const [screen, setScreen] = useState<Screen>('sources')
  const [question, setQuestion] = useState('budget')
  const [selectedSources, setSelectedSources] = useState<string[]>(["0","1"])
  const [sourceResult, setSourceResult] = useState<import('@acaprino/sigrid/assemblies').DocumentResult | null>(null)
  const [extracted, setExtracted] = useState<Readonly<Record<string, import('@acaprino/sigrid/components').ExtractedValue>>>({})
  const [decisions, setDecisions] = useState<Record<string, import('@acaprino/sigrid/assemblies').EditDecision>>({})
  const [redaction, setRedaction] = useState<import('@acaprino/sigrid/assemblies').RedactionDraft>({"text":"Send proof AT-042 to dana@example.org.","terms":["AT-042"],"email":true,"phone":true})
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
          </BottomTabs>
        ) : undefined
      }
    >
      <Places current={screen} screens={content} />
    </AppShell>
  )
}
