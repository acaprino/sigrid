// A team wiki in the frame of the toolkit: the pages in a tree, a home that shows the ways in, and a page of reading
// (`ReadingLayout`) with its head, its index, its facts, its notes and the pages beside it.
import * as React from 'react'
import { colorTheme } from '../src/index'
import { Avatar, Card, Column, Grid, Heading, Icon, Text, type IconName } from '../src/primitives'
import { ArticleHeader, FootnoteRef, Footnotes, Infobox, ItemList, ItemRow, MarkdownBlocks, Note, OnThisPage, PageTurn, Prose, PullQuote, TextColumns, markdownHeadings, type OnThisPageItem } from '../src/components'
import { Tree, type TreeNode } from '../src/assemblies'
import { AppShell, BottomTab, BottomTabs, NavItem, ReadingLayout, Sidebar, Toolbar, ToolbarBrand, ToolbarButton } from '../src/layout'
import { Host, type AppProps } from './hosts'

const APP = 'almanac'
const APP_NAME = 'Almanac'
// design-check-ignore-next-line color-value: Almanac's accent is an input to the theme engine.
export const THEME = colorTheme({ id: APP, label: APP_NAME, color: '#8a4b2a' })

type Section = { id: string; name: string; icon: IconName; about: string }
type WikiPage = {
  id: string
  section: string
  title: string
  lead: string
  author: string
  changed: string
  minutes: number
  status: string
  /** The text as Markdown; the page written by hand below has none. */
  text?: string
}

const SECTIONS: readonly Section[] = [
  { id: 'start', name: 'Getting started', icon: 'globe', about: 'What a new teammate reads in the first week.' },
  { id: 'design', name: 'Design', icon: 'appearance', about: 'How our screens and our pages are set.' },
  { id: 'practice', name: 'Working together', icon: 'tasks', about: 'Reviews, releases and how we decide.' },
]

const PAGES: readonly WikiPage[] = [
  {
    id: 'welcome', section: 'start', title: 'Welcome to the studio', author: 'Rae Chen', changed: '28 November', minutes: 3, status: 'Reviewed',
    lead: 'Where things are, who to ask, and what the first week looks like.',
    text: 'The studio is twelve people in two rooms and a shared channel. Nothing here is urgent on your first day.\n\n## Your first week\n\nRead the three pages of this section, then sit with one person from each team for an hour.\n\n- [x] Get your account\n- [ ] Read «How we review»\n- [ ] Ship one small fix\n\n## Who to ask\n\nAda keeps the design pages, Marco the release notes. For anything else, ask in the shared channel: someone has had the same question.\n\n> A question asked in the open is answered once.\n\n## Where things are\n\nPlans live in the task app, decisions in this wiki, and everything that is still a draft stays in notes.',
  },
  {
    id: 'tools', section: 'start', title: 'Tools and accounts', author: 'Marco Bianchi', changed: '21 November', minutes: 2, status: 'Reviewed',
    lead: 'The few tools everyone uses, and how to get into each.',
    text: 'We keep the list short on purpose: every tool is one more place to look.\n\n## Accounts\n\n1. Mail and calendar\n2. The task app\n3. This wiki\n\n## Asking for access\n\nWrite to the owner of the tool, named on its page. Access is usually given the same day.',
  },
  {
    id: 'typography', section: 'design', title: 'How we set a page of reading', author: 'Ada Moretti', changed: '4 December', minutes: 6, status: 'Reviewed',
    lead: 'An interface is scanned; an article is read. The same tokens serve both, but a page of reading asks for larger steps, a narrower measure and more air between ideas.',
  },
  {
    id: 'colour', section: 'design', title: 'One accent, used sparingly', author: 'Ada Moretti', changed: '12 November', minutes: 4, status: 'Draft',
    lead: 'The accent says where to look and what is current. Everything else is ink on paper.',
    text: 'A screen with five colours has no accent: it has five.\n\n## What the accent is for\n\nThe one solid action of a screen, the current row, the progress of a task.\n\n## What it is not for\n\nLinks in running text, icons that only decorate, and headings.\n\n### Red\n\nRed is kept for what removes something, and for what failed.',
  },
  {
    id: 'reviews', section: 'practice', title: 'How we review', author: 'Rae Chen', changed: '30 November', minutes: 5, status: 'Reviewed',
    lead: 'A review is a second reader, not a gate. Here is what we look at and what we leave alone.',
    text: 'Most changes are read by one person within a day.\n\n## What a reviewer reads\n\n- What the change is for\n- What a person sees after it\n- What could surprise the next reader\n\n## What a reviewer leaves alone\n\nTaste, where the team has no rule. If it comes up twice, write the rule down on this page.\n\n## When two people disagree\n\nThe author decides, and says why in one line.',
  },
  {
    id: 'releases', section: 'practice', title: 'Release notes', author: 'Marco Bianchi', changed: '2 December', minutes: 2, status: 'Reviewed',
    lead: 'What changed, in the words of someone who uses it.',
    text: 'One page a release, the newest first.\n\n## December\n\n- Pages of the wiki have an index beside the text\n- The task app remembers the last view\n\n## November\n\n- Notes can be archived and restored',
  },
]

const TYPOGRAPHY_INDEX: readonly OnThisPageItem[] = [
  { id: 'almanac-sizes', title: 'Fewer sizes, larger jumps' },
  { id: 'almanac-space', title: 'Inside is tighter than outside', level: 3 },
  { id: 'almanac-columns', title: 'Columns, for text that is consulted' },
]
const TYPOGRAPHY_NOTES = [
  { id: 'almanac-weight', text: 'The body is weight 400 in the ink; emphasis is 600, never a colour. Secondary text is the muted ink, not a lighter weight.' },
  { id: 'almanac-measure', text: 'Sixty-five characters is a ceiling, not a target: a line of forty-five reads as well.' },
] as const

/** The page written by hand: every part of a page of reading, in its place. */
function TypographyText() {
  return (
    <Prose size="lg">
      <p>
        Most of what feels finished in a text is contrast, not decoration: a title that is clearly a title, a lead that is clearly a lead, and a body that stays out of
        the way<FootnoteRef id="almanac-weight" number={1} />. When every line is nearly the same size and weight, the eye has nowhere to land.
      </p>
      <h2 id="almanac-sizes">Fewer sizes, larger jumps</h2>
      <p>
        A page of reading keeps five steps: 18 for the body, 20 for a part, 24 for a section, 30 for a narrow title and 40 for the name of the page. Each is at least a
        fifth larger than the one before, so no two can be taken for each other.
      </p>
      <PullQuote cite="From the layout guidelines">Space is the cheapest way to say that two things belong together, and that a third does not.</PullQuote>
      <h3 id="almanac-space">Inside is tighter than outside</h3>
      <p>
        The lines of a paragraph sit closer than two paragraphs, and two paragraphs closer than a heading and what came before it. A card follows the same rule: its
        padding is smaller than the gap to its neighbour<FootnoteRef id="almanac-measure" number={2} />.
      </p>
      <Note title="Rule of thumb">Double the space each time you go one level out: 8 inside a group, 16 between groups, 32 between blocks, 64 between sections.</Note>
      <h2 id="almanac-columns">Columns, for text that is consulted</h2>
      <p>Two columns suit what is looked up rather than read from start to end: a glossary, the terms of a setting, release notes.</p>
      <TextColumns>
        <dl>
          <dt>Measure</dt>
          <dd>The length of a line, in characters. Ours is 65 at most.</dd>
        </dl>
        <dl>
          <dt>Leading</dt>
          <dd>The distance from one line to the next. Tighter the larger the text.</dd>
        </dl>
        <dl>
          <dt>Lead</dt>
          <dd>The first sentences of a page, set larger, that say what it is about.</dd>
        </dl>
        <dl>
          <dt>Kicker</dt>
          <dd>The small word over a title: the section a page belongs to.</dd>
        </dl>
      </TextColumns>
      <hr />
      <p>The same rules hold on a phone: the name of the page steps down to 30, the index folds above the text, and the columns become one.</p>
    </Prose>
  )
}

const sectionOf = (page: WikiPage) => SECTIONS.find((section) => section.id === page.section)!
const NODES: readonly TreeNode[] = SECTIONS.map((section) => ({
  id: section.id,
  name: section.name,
  icon: 'folder',
  openIcon: 'folderOpen',
  children: PAGES.filter((page) => page.section === section.id).map((page) => ({ id: page.id, name: page.title, icon: 'file' })),
}))

type View = 'home' | 'pages' | 'page'

export function Almanac({ device, host, animated, density, look }: AppProps) {
  const phone = device === 'phone'
  const [view, setView] = React.useState<View>(phone ? 'home' : 'page')
  const [current, setCurrent] = React.useState('typography')
  const [sidebarOpen, setSidebarOpen] = React.useState(false)
  const [collapsed, setCollapsed] = React.useState(false)
  const title = React.useRef<HTMLHeadingElement>(null)
  const turned = React.useRef(false)

  const page = PAGES.find((item) => item.id === current)!
  const at = PAGES.indexOf(page)
  const open = (id: string) => {
    if (!PAGES.some((item) => item.id === id)) return
    turned.current = true
    setCurrent(id)
    setView('page')
    setSidebarOpen(false)
  }
  // A page that was turned to starts at its name: the focus goes there, and the frame scrolls it into view.
  React.useEffect(() => {
    if (view !== 'page' || !turned.current) return
    turned.current = false
    title.current?.focus()
  }, [current, view])

  const index: readonly OnThisPageItem[] = page.text
    ? markdownHeadings(page.text).flatMap(({ id, text, level }) => (level === 2 || level === 3 ? [{ id, title: text, level }] : []))
    : TYPOGRAPHY_INDEX
  const linked = PAGES.filter((item) => item.section === page.section && item.id !== page.id)
  const turn = (to: WikiPage | undefined) => (to ? { title: to.title, onClick: () => open(to.id) } : undefined)

  const tree = (
    <Tree aria-label="Pages" nodes={NODES} selected={view === 'page' ? current : null} onSelect={(id) => open(id)} defaultExpanded={SECTIONS.map((section) => section.id)} animated={animated} />
  )

  const home = (
    <Column gap="2xl" pad="xl" width="page">
      <Column gap="sm">
        <Heading size="page">{APP_NAME}</Heading>
        <Text as="p" variant="soft">What the studio has decided, written down once. Start from a section, or from what changed last.</Text>
      </Column>
      <Grid min="md" gap="xl">
        {SECTIONS.map((section) => (
          <Card key={section.id} as="section" aria-label={section.name}>
            <Column gap="xs">
              <Heading level={2} size="small" icon={<Icon name={section.icon} />}>{section.name}</Heading>
              <Text as="p" variant="note">{section.about}</Text>
            </Column>
            <ItemList flush aria-label={section.name} animated={animated}>
              {PAGES.filter((item) => item.section === section.id).map((item) => (
                <ItemRow key={item.id} title={item.title} meta={`${item.minutes} min`} onClick={() => open(item.id)} />
              ))}
            </ItemList>
          </Card>
        ))}
      </Grid>
    </Column>
  )

  const reading = (
    <ReadingLayout
      key={page.id}
      asideLabel="About this page"
      header={
        <ArticleHeader
          titleRef={title}
          kicker={sectionOf(page).name}
          title={page.title}
          lead={page.lead}
          meta={<><Avatar name={page.author} size="xs" decorative /><span><strong>{page.author}</strong> · Updated {page.changed} · {page.minutes} min read</span></>}
        />
      }
      index={<OnThisPage items={index} />}
      aside={
        <>
          <Infobox title="Page info" items={[{ name: 'Owner', value: page.author }, { name: 'Status', value: page.status }, { name: 'Section', value: sectionOf(page).name }]} />
          {linked.length > 0 ? (
            <Column gap="xs">
              <Heading level={2} size="label">In this section</Heading>
              <ItemList flush aria-label="In this section" animated={animated}>
                {linked.map((item) => <ItemRow key={item.id} title={item.title} onClick={() => open(item.id)} />)}
              </ItemList>
            </Column>
          ) : null}
        </>
      }
      footer={
        <>
          {page.text ? null : <Footnotes items={TYPOGRAPHY_NOTES} />}
          <PageTurn previous={turn(PAGES[at - 1])} next={turn(PAGES[at + 1])} />
        </>
      }
    >
      {page.text ? <MarkdownBlocks text={page.text} variant="article" size="lg" /> : <TypographyText />}
    </ReadingLayout>
  )

  return (
    <Host app={APP} device={device} host={host} animated={animated} theme={THEME} look={look} density={density} wide address={`${APP}.example/${view === 'page' ? `${page.section}/${page.id}` : view}`}>
      <AppShell
        desktop={!phone && host === 'native'}
        frame="sheet"
        top="unified"
        contentLabel={view === 'page' ? page.title : view === 'pages' ? 'Pages' : APP_NAME}
        sidebarHead={<ToolbarBrand name={APP_NAME} />}
        sidebarCollapsed={collapsed}
        onSidebarCollapsedChange={setCollapsed}
        onSidebarOpen={() => setSidebarOpen(true)}
        dragProps={!phone && host === 'native' ? { 'data-tauri-drag-region': '' } : undefined}
        topActions={
          phone ? (
            <Toolbar aria-label={`${APP_NAME} navigation`}>
              <ToolbarButton label="Back to pages" icon={<Icon name="back" />} absent={view !== 'page'} onClick={() => setView('pages')} animated={animated} />
            </Toolbar>
          ) : undefined
        }
        sidebar={
          phone ? undefined : (
            <Sidebar aria-label="Wiki" open={sidebarOpen} onOpenChange={setSidebarOpen} animated={animated}>
              <NavItem current={view === 'home'} onClick={() => { setView('home'); setSidebarOpen(false) }} icon={<Icon name="all" />}>Home</NavItem>
              {tree}
            </Sidebar>
          )
        }
        bottomBar={
          phone ? (
            <BottomTabs aria-label="Wiki" value={view === 'home' ? 'home' : 'pages'} onValueChange={(next) => setView(next as View)} onReselect={() => setView(view === 'home' ? 'home' : 'pages')}>
              <BottomTab value="home" icon={<Icon name="all" />}>Home</BottomTab>
              <BottomTab value="pages" icon={<Icon name="file" />}>Pages</BottomTab>
            </BottomTabs>
          ) : undefined
        }
      >
        {view === 'home' ? home : view === 'pages' ? <Column pad="sm">{tree}</Column> : reading}
      </AppShell>
    </Host>
  )
}
