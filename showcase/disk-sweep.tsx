// Disk Sweep makes the space a cleanup can reclaim visible before committing, inside a simulated native window.
import * as React from 'react'
import { colorTheme } from '../src/index'
import { Badge, Button, Checkbox, Cluster, Column, Heading, Icon, Kbd, Progress, Text, TextList, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { ConfirmDialog, DescriptionList, Empty, ItemGroup, ItemList, ItemRow, Note, SearchField } from '../src/components'
import { AppShell, DrawerButton, Inspector, NavItem, Panel, Sidebar, SidebarGroup, Toolbar, ToolbarBrand, ToolbarButton, ToolbarSpacer, ToolbarTab, ToolbarTabs } from '../src/layout'
import { CommandPalette, CommandsProvider, useCommand, useCommandPalette } from '../src/assemblies'
import { AppBar, Host, appKeys, type AppProps } from './hosts'

// design-check-ignore-next-line color-value: the existing Disk Sweep app accent passed to the theme engine.
const THEME = colorTheme({ id: 'disk-sweep', label: 'Disk Sweep', color: '#8a5a12', spot: 'balanced' })

const CATEGORIES = {
  all: { name: 'All findings', icon: 'all' },
  system: { name: 'System', icon: 'device' },
  browser: { name: 'Browsers', icon: 'globe' },
  development: { name: 'Development', icon: 'code' },
  registry: { name: 'Registry', icon: 'settings' },
} satisfies Record<string, { name: string; icon: IconName }>

type Category = keyof typeof CATEGORIES
type View = 'cleanup' | 'history'
type FindingLevel = 'recommended' | 'optional' | 'caution' | 'blocked'
type Filter = 'all' | 'selected' | 'caution'

type Finding = {
  id: string
  category: Exclude<Category, 'all'>
  name: string
  level: FindingLevel
  info: string
  path: string
  entries: number
  megabytes: number
}

const FINDINGS: readonly Finding[] = [
  { id: 'update', category: 'system', name: 'Windows update cache', level: 'recommended', info: 'Removes cached installers. Windows can download them again.', path: '%WINDIR%\\SoftwareDistribution\\Download', entries: 917, megabytes: 1250 },
  { id: 'firefox', category: 'browser', name: 'Firefox cache', level: 'recommended', info: 'Removes saved copies of web pages. Keeps bookmarks and sign-ins.', path: '%LOCALAPPDATA%\\Mozilla\\Firefox\\Profiles\\*\\cache2', entries: 5300, megabytes: 1500 },
  { id: 'npm', category: 'development', name: 'npm cache', level: 'recommended', info: 'Removes cached downloads. Installed packages stay in your projects.', path: '%LOCALAPPDATA%\\npm-cache', entries: 18340, megabytes: 2100 },
  { id: 'temp', category: 'system', name: 'Temporary files', level: 'recommended', info: 'Removes temporary files that are no longer in use.', path: '%TEMP%', entries: 283, megabytes: 640 },
  { id: 'thumbnails', category: 'system', name: 'Thumbnail cache', level: 'optional', info: 'File Explorer rebuilds thumbnails the next time you open a folder.', path: '%LOCALAPPDATA%\\Microsoft\\Windows\\Explorer\\thumbcache_*.db', entries: 24, megabytes: 180 },
  { id: 'cargo', category: 'development', name: 'Cargo registry cache', level: 'optional', info: 'Cargo downloads these crates again when a build needs them.', path: '%USERPROFILE%\\.cargo\\registry\\cache', entries: 9120, megabytes: 3250 },
  { id: 'cookies', category: 'browser', name: 'Firefox cookies', level: 'caution', info: 'Removing cookies can sign you out of websites and reset site preferences.', path: '%APPDATA%\\Mozilla\\Firefox\\Profiles\\*\\cookies.sqlite', entries: 6410, megabytes: 40 },
  { id: 'models', category: 'development', name: 'Hugging Face model cache', level: 'caution', info: 'Local tools will need to download these models before using them again.', path: '%USERPROFILE%\\.cache\\huggingface', entries: 64, megabytes: 14000 },
  { id: 'associations', category: 'registry', name: 'Orphaned file associations', level: 'caution', info: 'Removes associations with missing programs. Review the entries if an app was moved to another drive.', path: 'HKEY_CURRENT_USER\\Software\\Classes', entries: 27, megabytes: 0 },
  { id: 'chrome', category: 'browser', name: 'Chrome cache', level: 'blocked', info: 'Chrome is open and its cache is locked. Close Chrome before scanning it.', path: '%LOCALAPPDATA%\\Google\\Chrome\\User Data\\*\\Cache', entries: 0, megabytes: 0 },
]

const FINDING_GROUPS: readonly { level: FindingLevel; title: string; icon: IconName }[] = [
  { level: 'recommended', title: 'Recommended', icon: 'check' },
  { level: 'optional', title: 'Optional', icon: 'folder' },
  { level: 'caution', title: 'Review first', icon: 'alert' },
  { level: 'blocked', title: 'Needs attention', icon: 'info' },
]

type Cleanup = {
  id: number
  findings: readonly Finding[]
}

const categoryEntries = Object.entries(CATEGORIES) as [Category, (typeof CATEGORIES)[Category]][]
const numberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
const sizeOf = (megabytes: number) => {
  if (megabytes === 0) return '0 B'
  return megabytes < 1000 ? `${numberFormat.format(megabytes)} MB` : `${numberFormat.format(megabytes / 1000)} GB`
}
const spaceOf = (findings: readonly Finding[]) => sizeOf(findings.reduce((total, finding) => total + finding.megabytes, 0))
const countOf = (count: number, label: string) => numberFormat.format(count) + ' ' + label + (count === 1 ? '' : 's')

export function DiskSweep(props: Pick<AppProps, 'animated' | 'density' | 'look'>) {
  return (
    <CommandsProvider keysIn={appKeys('disk-sweep')} palette={false}>
      <DiskSweepApp {...props} />
    </CommandsProvider>
  )
}

function DiskSweepApp({ animated, density, look }: Pick<AppProps, 'animated' | 'density' | 'look'>) {
  const [view, setView] = React.useState<View>('cleanup')
  const [category, setCategory] = React.useState<Category>('all')
  const [drawer, setDrawer] = React.useState(false)
  const [filter, setFilter] = React.useState<Filter>('all')
  const [search, setSearch] = React.useState('')
  const [finding, setFinding] = React.useState<Finding | null>(null)
  const [selectedIds, setSelectedIds] = React.useState(() => new Set(FINDINGS.filter((item) => item.level === 'recommended').map((item) => item.id)))
  const [history, setHistory] = React.useState<readonly Cleanup[]>([])
  const [scan, setScan] = React.useState<number | null>(null)
  const [scanMessage, setScanMessage] = React.useState('Scan complete')
  const [review, setReview] = React.useState(false)
  const { setOpen: setPaletteOpen } = useCommandPalette()

  const removedIds = new Set(history.flatMap((run) => run.findings.map((item) => item.id)))
  const remaining = FINDINGS.filter((item) => !removedIds.has(item.id))
  const selected = remaining.filter((item) => selectedIds.has(item.id))
  const query = search.trim().toLowerCase()
  const visible = remaining.filter((item) => (
    (category === 'all' || item.category === category)
    && (filter === 'all' || (filter === 'selected' ? selectedIds.has(item.id) : item.level === 'caution'))
    && item.name.toLowerCase().includes(query)
  ))
  const scanning = scan !== null
  const canReview = view === 'cleanup' && !scanning && !review && selected.length > 0
  const lastRun = history[0]

  // The scan drives the preview progress only. The sample findings are entirely local data.
  React.useEffect(() => {
    if (scan === null) return
    const step = window.setTimeout(() => {
      if (scan >= FINDING_GROUPS.length) {
        setScan(null)
        setScanMessage('Scan complete')
      } else {
        setScan(scan + 1)
      }
    }, 360)
    return () => window.clearTimeout(step)
  }, [scan])

  const startScan = () => {
    setView('cleanup')
    setFinding(null)
    setScanMessage('Scanning')
    setScan(1)
  }

  const cancelScan = () => {
    setScan(null)
    setScanMessage('Scan canceled')
  }

  const changeView = (next: View) => {
    setView(next)
    setFinding(null)
    setDrawer(false)
  }

  const changeCategory = (next: Category) => {
    changeView('cleanup')
    setCategory(next)
    setFilter('all')
    setSearch('')
  }

  const choose = (item: Finding, checked: boolean) => {
    if (scanning || review || item.level === 'blocked') return
    setSelectedIds((current) => {
      const next = new Set(current)
      if (checked) next.add(item.id)
      else next.delete(item.id)
      return next
    })
  }

  const completeCleanup = () => {
    if (!review || selected.length === 0) return
    setHistory((runs) => [{ id: runs.length + 1, findings: selected }, ...runs])
    setSelectedIds(new Set())
    setReview(false)
    changeView('history')
  }

  useCommand({ id: 'disk-sweep.scan', label: 'Scan again', keys: 'A', icon: <Icon name="refresh" />, when: !scanning && !review, run: startScan })
  useCommand({ id: 'disk-sweep.cancel-scan', label: 'Cancel scan', icon: <Icon name="stop" />, when: scanning, run: cancelScan })
  useCommand({ id: 'disk-sweep.review', label: 'Review cleanup', icon: <Icon name="tasks" />, when: canReview, run: () => { setFinding(null); setReview(true) } })
  useCommand({ id: 'disk-sweep.history', label: 'View cleanup history', icon: <Icon name="history" />, when: !review && view !== 'history', run: () => changeView('history') })

  const scope = remaining.filter((item) => category === 'all' || item.category === category)
  const cautionCount = selected.filter((item) => item.level === 'caution').length
  const status = scanning ? (
    <>
      <Text variant="strong">Scanning</Text>
      <Progress aria-label="Scan progress" max={FINDING_GROUPS.length} value={scan} inline size="sm" showValue />
    </>
  ) : (
    <>
      <Badge variant="outline">{view === 'history' && lastRun ? 'Cleanup complete' : scanMessage}</Badge>
      <Text variant="caption">Sample data</Text>
    </>
  )

  const confirmation = (
    <ConfirmDialog
      animated={animated}
      open={review}
      onOpenChange={setReview}
      title={'Remove ' + countOf(selected.length, 'item') + '?'}
      description={'This simulated cleanup would reclaim ' + spaceOf(selected) + ' from the sample files.'}
      cancelLabel="Keep reviewing"
      confirmLabel="Clean selected"
      onConfirm={completeCleanup}
    >
      <Column gap="md">
        <TextList items={selected.map((item) => item.name)} />
        {cautionCount > 0 && (
          <Note title={countOf(cautionCount, 'item') + ' to review'} tone="warning" announce={false}>
            {selected.filter((item) => item.level === 'caution').map((item) => <Text key={item.id} as="p">{item.info}</Text>)}
          </Note>
        )}
      </Column>
    </ConfirmDialog>
  )

  return (
    <Host app="disk-sweep" device="desktop" host="native" animated={animated} theme={THEME} look={look} density={density} address="disk-sweep.example" wide>
      <AppShell
        desktop
        frame="sheet"
        defaultSidebarWidth={208}
        contentLabel={view === 'cleanup' ? 'Cleanup findings' : 'Cleanup history'}
        titleBar={
          <AppBar device="desktop" host="native" label="Disk Sweep">
            <DrawerButton label="Open categories" onOpen={() => setDrawer(true)} animated={animated} />
            <ToolbarBrand name="Disk Sweep" />
            <ToolbarSpacer />
            <ToolbarButton label="Commands" icon={<Icon name="search" />} onClick={() => setPaletteOpen(true)} disabled={review} animated={animated}>
              Commands
            </ToolbarButton>
          </AppBar>
        }
        tabs={
          <Toolbar aria-label="Disk Sweep views">
            <ToolbarTabs aria-label="Views" value={view} onValueChange={(next) => changeView(next === 'history' ? 'history' : 'cleanup')}>
              <ToolbarTab value="cleanup" icon={<Icon name="tasks" />}>Cleanup</ToolbarTab>
              <ToolbarTab value="history" icon={<Icon name="history" />}>History</ToolbarTab>
            </ToolbarTabs>
          </Toolbar>
        }
        sidebar={
          <Sidebar aria-label="Cleanup categories" open={drawer} onOpenChange={setDrawer}>
            <SidebarGroup label="Cleanup categories" icon={<Icon name="filter" />}>
              {categoryEntries.map(([id, entry]) => (
                <NavItem
                  key={id}
                  current={view === 'cleanup' && category === id}
                  icon={<Icon name={entry.icon} />}
                  end={<Text variant="caption">{remaining.filter((item) => id === 'all' || item.category === id).length}</Text>}
                  onClick={() => changeCategory(id)}
                >
                  {entry.name}
                </NavItem>
              ))}
            </SidebarGroup>
          </Sidebar>
        }
        status={status}
        inspector={
          <Inspector title="Cleanup details" open={finding !== null} onOpenChange={(open) => { if (!open) setFinding(null) }} animated={animated}>
            {finding && (
              <Column gap="lg">
                <Column gap="xs">
                  <Heading size="small">{finding.name}</Heading>
                  <Text as="p" variant="soft">{finding.info}</Text>
                </Column>
                <DescriptionList items={[
                  { name: 'Category', value: CATEGORIES[finding.category].name },
                  { name: 'Status', value: FINDING_GROUPS.find((group) => group.level === finding.level)?.title },
                  finding.level !== 'blocked' && { name: 'Entries', value: numberFormat.format(finding.entries) },
                  finding.level !== 'blocked' && { name: 'Space', value: sizeOf(finding.megabytes) },
                  { name: 'Path', value: finding.path, code: true },
                ]} />
                {finding.level !== 'blocked' && (
                  <Checkbox label="Include in cleanup" checked={selectedIds.has(finding.id)} disabled={scanning} onCheckedChange={(checked) => choose(finding, checked === true)} animated={animated} />
                )}
              </Column>
            )}
          </Inspector>
        }
        actions={(
          <>
            <Button variant="outline" size="sm" command={scanning ? 'disk-sweep.cancel-scan' : 'disk-sweep.scan'}>
              <Icon name={scanning ? 'stop' : 'refresh'} />
              {scanning ? 'Cancel scan' : 'Scan again'}
              {!scanning && <Kbd>A</Kbd>}
            </Button>
            {view === 'cleanup' ? (
              <Button size="sm" command="disk-sweep.review" disabledReason={scanning ? 'Wait for the scan or cancel it first.' : 'Select at least one item to clean.'}>
                Review cleanup
              </Button>
            ) : (
              <Button size="sm" onAction={() => changeView('cleanup')}>Back to cleanup</Button>
            )}
          </>
        )}
      >
        {view === 'cleanup' ? (
          <Panel
            title={CATEGORIES[category].name}
            subtitle={query || filter !== 'all' ? countOf(visible.length, 'result') : countOf(scope.length, 'finding')}
            tools={(
              <>
                <SearchField value={search} onValueChange={setSearch} aria-label="Search findings" placeholder="Search findings" />
                <ToggleGroup aria-label="Filter findings" value={filter} onValueChange={(next) => setFilter(next === 'selected' || next === 'caution' ? next : 'all')} animated={animated}>
                  <ToggleGroupItem value="all">All</ToggleGroupItem>
                  <ToggleGroupItem value="selected">Selected</ToggleGroupItem>
                  <ToggleGroupItem value="caution">Caution</ToggleGroupItem>
                </ToggleGroup>
              </>
            )}
          >
            <Column pad="lg" gap="lg">
              <Column gap="xs">
                <Heading size="page">{spaceOf(selected)} selected</Heading>
                <Cluster gap="sm">
                  <Text variant="soft">{countOf(selected.length, 'item')} across all categories</Text>
                  {cautionCount > 0 && <Badge tone="warning">{cautionCount} to review</Badge>}
                </Cluster>
              </Column>
              {visible.length > 0 ? FINDING_GROUPS.map((group) => {
                const found = visible.filter((item) => item.level === group.level)
                return found.length === 0 ? null : (
                  <ItemGroup key={group.level} title={group.title} level={3} icon={<Icon name={group.icon} />} count={found.length}>
                    <ItemList aria-label={group.title} animated={animated}>
                      {found.map((item) => (
                        <ItemRow
                          key={item.id}
                          title={item.name}
                          wrapTitle
                          description={item.level === 'blocked' ? 'Chrome is open' : CATEGORIES[item.category].name}
                          meta={item.level === 'blocked' ? undefined : sizeOf(item.megabytes)}
                          current={finding?.id === item.id}
                          control={(
                            <Checkbox
                              aria-label={'Include ' + item.name}
                              checked={selectedIds.has(item.id)}
                              disabled={scanning || item.level === 'blocked'}
                              onCheckedChange={(checked) => choose(item, checked === true)}
                              animated={animated}
                            />
                          )}
                          onClick={() => setFinding(item)}
                        />
                      ))}
                    </ItemList>
                  </ItemGroup>
                )
              }) : (
                <Empty
                  title={query || filter !== 'all' ? 'No matching findings' : 'Nothing to clean here'}
                  description={query || filter !== 'all' ? 'Clear the search and filter to see every finding in this category.' : 'Other categories may still contain files you can review.'}
                  action={query || filter !== 'all' ? <Button variant="outline" onAction={() => { setSearch(''); setFilter('all') }}>Clear filters</Button> : undefined}
                />
              )}
            </Column>
          </Panel>
        ) : (
          <Panel title="Cleanup history" subtitle={countOf(history.length, 'run')}>
            {lastRun ? (
              <Column pad="lg" gap="xl">
                <Column gap="xs">
                  <Heading size="page">{spaceOf(lastRun.findings)} reclaimed</Heading>
                  <Text variant="soft">Removed {countOf(lastRun.findings.length, 'item')} in the last cleanup.</Text>
                </Column>
                {history.map((run, index) => (
                  <ItemGroup key={run.id} title={index === 0 ? 'Latest cleanup' : 'Cleanup ' + run.id} icon={<Icon name="history" />} count={run.findings.length} level={3} collapsible defaultOpen={index === 0} animated={animated}>
                    <ItemList aria-label={index === 0 ? 'Latest cleanup' : 'Cleanup ' + run.id}>
                      {run.findings.map((item) => (
                        <ItemRow key={item.id} plain title={item.name} wrapTitle description={CATEGORIES[item.category].name} meta={sizeOf(item.megabytes)} />
                      ))}
                    </ItemList>
                  </ItemGroup>
                ))}
              </Column>
            ) : (
              <Empty fill title="No cleanups yet" description="Your removed items and reclaimed space will appear here after the first cleanup." />
            )}
          </Panel>
        )}
        <CommandPalette animated={animated} />
        {confirmation}
      </AppShell>
    </Host>
  )
}
