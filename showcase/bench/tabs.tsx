// Isolated bench for `Tabs`, `TabsList`, `TabsTrigger`, and `TabsContent` (controlled selection, automatic &
// manual activation, custom `ids`, disabled tab, reselect `onClick`, icons, sliding `animated` highlight,
// standalone strip with trailing `end` close buttons, and `scroll` shade + `overflow="buttons"` narrow lists).
import * as React from 'react'
import {
  Button,
  Cluster,
  Column,
  Heading,
  Icon,
  Separator,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Text,
} from '../../src/primitives'

type WorkspaceTab = 'plan' | 'logs' | 'hold' | 'keys'
type ManualTab = 'home' | 'docs' | 'prefs'
type DocTab = 'notes' | 'draft' | 'specs'

type OpenDoc = {
  value: DocTab
  label: string
  closable: boolean
}

const INITIAL_DOCS: readonly OpenDoc[] = [
  { value: 'notes', label: 'Notes', closable: true },
  { value: 'draft', label: 'Draft', closable: true },
  { value: 'specs', label: 'Specs', closable: false },
]

const SHADE_TABS = [
  { value: 'general', label: 'General', copy: 'General workspace settings and defaults.' },
  { value: 'members', label: 'Members', copy: 'Team directory and role assignments.' },
  { value: 'billing', label: 'Billing', copy: 'Invoices, seats, and usage summaries.' },
  { value: 'security', label: 'Security', copy: 'Single sign-on and session policies.' },
  { value: 'webhooks', label: 'Webhooks', copy: 'Outbound event endpoints and retries.' },
  { value: 'exports', label: 'Exports', copy: 'Scheduled archive downloads and formats.' },
  { value: 'audit', label: 'Audit', copy: 'Immutable audit trail of workspace actions.' },
] as const

const BUTTON_TABS = [
  { value: 'overview', label: 'Overview', copy: 'Cluster status and active database nodes.' },
  { value: 'schema', label: 'Schema', copy: 'Tables, constraints, and migration history.' },
  { value: 'indexes', label: 'Indexes', copy: 'B-tree and GIN index utilization.' },
  { value: 'backups', label: 'Backups', copy: 'Automated daily snapshots and retention.' },
  { value: 'replicas', label: 'Replicas', copy: 'Read-replica lag across regions.' },
  { value: 'metrics', label: 'Metrics', copy: 'Throughput, latency, and cache hit ratios.' },
  { value: 'alerts', label: 'Alerts', copy: 'Threshold notifications and paging rules.' },
] as const

export default function TabsBench() {
  const [workspaceTab, setWorkspaceTab] = React.useState<WorkspaceTab>('plan')
  const [workspaceChanges, setWorkspaceChanges] = React.useState(0)
  const [reselects, setReselects] = React.useState(0)
  const [logPings, setLogPings] = React.useState(0)

  const [manualTab, setManualTab] = React.useState<ManualTab>('home')
  const [manualChanges, setManualChanges] = React.useState(0)

  const [openDocs, setOpenDocs] = React.useState<readonly OpenDoc[]>(INITIAL_DOCS)
  const [docTab, setDocTab] = React.useState<DocTab>('notes')

  const [showOverflow, setShowOverflow] = React.useState(false)
  const [shadeTab, setShadeTab] = React.useState<string>('general')
  const [buttonTab, setButtonTab] = React.useState<string>('overview')

  const handleWorkspaceChange = React.useCallback((next: WorkspaceTab) => {
    setWorkspaceTab(next)
    setWorkspaceChanges((n) => n + 1)
  }, [])

  const handleManualChange = React.useCallback((next: ManualTab) => {
    setManualTab(next)
    setManualChanges((n) => n + 1)
  }, [])

  const closeDoc = React.useCallback((target: DocTab) => {
    setOpenDocs((prev) => {
      const next = prev.filter((doc) => doc.value !== target)
      if (next.length === 0) return prev
      setDocTab((current) => (current === target ? next[0]!.value : current))
      return next
    })
  }, [])

  const restoreDocs = React.useCallback(() => {
    setOpenDocs(INITIAL_DOCS)
    setDocTab('notes')
  }, [])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Tabs bench</Heading>
        <Text variant="muted" data-testid="tabs-telemetry">
          workspace:{workspaceTab} changes:{workspaceChanges} reselects:{reselects} manual:{manualTab} manualChanges:{manualChanges} doc:{docTab} open:{openDocs.map((d) => d.value).join(',')} shade:{shadeTab} buttons:{buttonTab}
        </Text>
      </Column>

      {/* Core controlled tabs: automatic activation, animated highlight, custom ids, disabled tab, reselect onClick. */}
      <Column as="section" gap="md" data-testid="workspace-tabs-section">
        <Heading level={2}>Workspace</Heading>
        <Tabs
          value={workspaceTab}
          onValueChange={handleWorkspaceChange}
          animated
          ids={{
            trigger: (v) => `ws-tab-${v}`,
            content: (v) => `ws-panel-${v}`,
          }}
        >
          <TabsList aria-label="Workspace sections" scroll>
            <TabsTrigger
              value="plan"
              onClick={() => {
                if (workspaceTab === 'plan') setReselects((n) => n + 1)
              }}
            >
              Plan
            </TabsTrigger>
            <TabsTrigger
              value="logs"
              onClick={() => {
                if (workspaceTab === 'logs') setReselects((n) => n + 1)
              }}
            >
              Logs
            </TabsTrigger>
            <TabsTrigger value="hold" disabled>
              Hold
            </TabsTrigger>
            <TabsTrigger
              value="keys"
              onClick={() => {
                if (workspaceTab === 'keys') setReselects((n) => n + 1)
              }}
            >
              Keys
            </TabsTrigger>
          </TabsList>
          <TabsContent value="plan">
            <Text as="p">Roadmap milestones and sprint priorities live here.</Text>
          </TabsContent>
          <TabsContent value="logs">
            <Column gap="sm" align="start">
              <Text as="p">Live deployment output and build events stream here.</Text>
              <Button variant="outline" size="sm" onClick={() => setLogPings((n) => n + 1)}>
                Ping logs ({logPings})
              </Button>
            </Column>
          </TabsContent>
          <TabsContent value="hold">
            <Text as="p">Locked section is unavailable.</Text>
          </TabsContent>
          <TabsContent value="keys">
            <Text as="p">Workspace signing keys and webhook secrets are rotated monthly.</Text>
          </TabsContent>
        </Tabs>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setWorkspaceTab('plan')}>
            Reset workspace
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showOverflow}
            onClick={() => setShowOverflow((v) => !v)}
          >
            Overflow strips
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Manual activation with leading icons: arrow keys move focus only, Enter or Space confirms. */}
      <Column as="section" gap="md" data-testid="manual-tabs-section">
        <Heading level={2}>Manual activation</Heading>
        <Tabs value={manualTab} onValueChange={handleManualChange} activation="manual" animated>
          <TabsList aria-label="Manual views" scroll>
            <TabsTrigger value="home">
              <Icon name="home" />
              Home
            </TabsTrigger>
            <TabsTrigger value="docs">
              <Icon name="file" />
              Docs
            </TabsTrigger>
            <TabsTrigger value="prefs">
              <Icon name="settings" />
              Prefs
            </TabsTrigger>
          </TabsList>
          <TabsContent value="home">
            <Text as="p">Home summary updates only when confirmed with Enter or Space.</Text>
          </TabsContent>
          <TabsContent value="docs">
            <Text as="p">Reference manuals and workspace guides.</Text>
          </TabsContent>
          <TabsContent value="prefs">
            <Text as="p">Notification and display preferences.</Text>
          </TabsContent>
        </Tabs>
      </Column>

      <Separator decorative />

      {/* Standalone strip without panels, pairing triggers with trailing `end` close buttons. */}
      <Column as="section" gap="md" data-testid="standalone-tabs-section">
        <Heading level={2}>Standalone strip</Heading>
        <Tabs value={docTab} onValueChange={setDocTab}>
          <TabsList aria-label="Open documents" scroll>
            {openDocs.map((doc) => (
              <TabsTrigger
                key={doc.value}
                value={doc.value}
                standalone
                end={
                  doc.closable ? (
                    <Button
                      variant="ghost"
                      size="icon-xs"
                      aria-label={`Close ${doc.label}`}
                      onClick={() => closeDoc(doc.value)}
                    >
                      <Icon name="close" />
                    </Button>
                  ) : undefined
                }
              >
                {doc.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={restoreDocs}>
            Restore tabs
          </Button>
        </Cluster>
      </Column>

      {showOverflow ? (
        <>
          <Separator decorative />
          <Column as="section" gap="md" data-testid="overflow-strips-section">
            <Heading level={2}>Overflow strips</Heading>
            <Tabs value={shadeTab} onValueChange={setShadeTab} animated>
              <TabsList aria-label="Scrollable shade tabs" scroll>
                {SHADE_TABS.map((item) => (
                  <TabsTrigger key={item.value} value={item.value}>
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {SHADE_TABS.map((item) => (
                <TabsContent key={item.value} value={item.value}>
                  <Text as="p">{item.copy}</Text>
                </TabsContent>
              ))}
            </Tabs>
            <Cluster gap="sm" wrap>
              <Button variant="outline" size="sm" onClick={() => setShadeTab('audit')}>
                Select Audit
              </Button>
            </Cluster>

            <Tabs value={buttonTab} onValueChange={setButtonTab}>
              <TabsList aria-label="Scrollable button tabs" overflow="buttons">
                {BUTTON_TABS.map((item) => (
                  <TabsTrigger key={item.value} value={item.value}>
                    {item.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {BUTTON_TABS.map((item) => (
                <TabsContent key={item.value} value={item.value}>
                  <Text as="p">{item.copy}</Text>
                </TabsContent>
              ))}
            </Tabs>
          </Column>
        </>
      ) : null}
    </Column>
  )
}
