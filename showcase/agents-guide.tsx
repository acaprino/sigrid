// The «For agents» view of the showcase: focused tabs + single-choice agent selector so developers only see the
// exact install commands and prompts for their own harness instead of 12 stacked snippets.
import * as React from 'react'
import pkg from '../package.json'
import { Card, Column, Tabs, TabsContent, TabsList, TabsTrigger, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { CopyButton } from '../src/components'
import { Code, Page, Section, See } from './parts'

const TARBALL = `https://github.com/acaprino/sigrid/releases/download/v${pkg.version}/acaprino-sigrid-${pkg.version}.tgz`
const PLUGIN_ZIP = `https://github.com/acaprino/sigrid/releases/download/v${pkg.version}/sigrid-plugin-${pkg.version}.zip`

/** A command, a prompt or a few lines of a file, as they are typed, with the button that copies them. */
function Snippet({ label, text }: { label: string; text: string }) {
  return (
    <Card pad="sm" gap="sm" data-agents-snippet="">
      <div className="flex items-center justify-between gap-3">
        <Text variant="note">{label}</Text>
        <CopyButton label={`Copy: ${label}`} value={text} />
      </div>
      <pre data-selectable="" tabIndex={0} className="min-w-0 overflow-auto whitespace-pre-wrap wrap-anywhere font-mono text-xs text-ink outline-hidden focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid">{text}</pre>
    </Card>
  )
}

/** Rows of a term and what it is, as the checks of the Guidelines view are drawn. */
function Terms({ items }: { items: readonly (readonly [string, React.ReactNode])[] }) {
  return (
    <dl className="@container flex max-w-3xl flex-col">
      {items.map(([term, text]) => (
        <div key={term} className="grid gap-1 border-t border-line py-3 first:border-t-0 @2xl:grid-cols-[15rem_minmax(0,1fr)] @2xl:gap-4">
          <dt><Code>{term}</Code></dt>
          <dd className="text-sm text-ink-soft">{text}</dd>
        </div>
      ))}
    </dl>
  )
}

// design-check-ignore-next-line color-value: CLI command example showing seed colour flag
const NEW_APP = `npx --yes --package ${TARBALL} sigrid-new my-app --name "My app" --color '#00857a'
cd my-app
npm install
npm run dev`

const PLUGIN_CLAUDE = `/plugin marketplace add acaprino/sigrid
/plugin install sigrid@sigrid`

const SETTINGS_CLAUDE = `{
  "extraKnownMarketplaces": { "sigrid": { "source": { "source": "github", "repo": "acaprino/sigrid" } } },
  "enabledPlugins": { "sigrid@sigrid": true }
}`

const PLUGIN_AGY = `curl -LO ${PLUGIN_ZIP}
unzip sigrid-plugin-${pkg.version}.zip -d sigrid
agy plugin install ./sigrid`

const PLUGIN_CODEX = `codex plugin marketplace add acaprino/sigrid --ref v${pkg.version}
codex plugin add sigrid@sigrid`

const PLUGIN_OPENCODE = `opencode plugin add 'github:acaprino/sigrid#v${pkg.version}::path:plugins/sigrid'`

const ONE_LINE = `For any interface work read node_modules/@acaprino/sigrid/AGENTS.md first and follow it.
After a change run npx --no sigrid-audit (and npx --no sigrid-look on the pages you changed).`

const EXISTING = `npm i ${TARBALL}`

const PROMPT_NEW = `Create a new app with the Sigrid UI system in the folder my-app:
1. Run: npx --yes --package ${TARBALL} sigrid-new my-app --name "My app"
2. cd my-app, npm install, then read AGENTS.md and follow it.
3. Build this: <what the app does, its screens, who uses it>.
4. Before you report, npm run build, npm run check and npm run look must pass. Say what you could not verify.`

const PROMPT_SCREEN = `Read node_modules/@acaprino/sigrid/AGENTS.md and follow it.
Add this screen: <what it shows and what a person does on it>.
When the context changes, identify what the person follows and keep that reference recognizable in both states.
Look every component up with npx --no sigrid-catalog before using it, write no class of your own,
and run npm run check and npm run look before you report.`

const CHECKS = `npx --no sigrid-audit     # unified audit: tokens, OKLCH theme contrast, scale/RTL, ADHD flow rules (+ optional --url for browser)
npm run check             # sigrid-check: the sources against DESIGN.md
npm run look              # sigrid-look: starts the app, opens each page at 390px and 1440px, in light and in dark`

const LOOKUP = [
  'npx --no sigrid-catalog Button            # a component: its entry, its props, its comment',
  'npx --no sigrid-catalog applyKeptScheme   # a function or a hook: how it is called',
  'npx --no sigrid-catalog --icons           # every name Icon draws',
  'npx --no sigrid-catalog --search-icons "prova di pagamento"  # search icons by meaning',
  // design-check-ignore-next-line color-value: CLI command example showing seed colour flag
  "npx --no sigrid-colors '#00857a'          # what a colour gives as the app's colour",
].join('\n')

const READS: readonly (readonly [string, React.ReactNode])[] = [
  ['AGENTS.md', 'How to start an app, how to set its look, how to build a screen, the rules broken most often, the two checks. Written for the version installed.'],
  ['agents/catalog.json', 'Every component with its props, every function and hook with how it is called, every icon name: written from the source, so it cannot fall behind it.'],
  ['agents/starter', 'A whole project, wired: the look in one file, the frame, the commands, light and dark, motion, sound, Undo. It is what sigrid-new writes.'],
  ['agents/examples', 'Whole apps to start from. In wallet.tsx, follow a payment with SlideToConfirm and Button morph from review to receipt. In trails.tsx and farther.tsx, see media Button glass, pop toggles and SpeedDial. In signup.tsx, see PinInput recoil. In errands.tsx, filter, search and tick while the frame holds still.'],
  ['DESIGN.md, docs/', 'The rules R1 to R14 and the tokens; how to lay out a screen, what changes on a phone, how to review a design.'],
  ['llms.txt', 'The index of all of it, for a tool that reads one.'],
]

const SKILLS: readonly (readonly [string, React.ReactNode])[] = [
  ['sigrid', 'Build or change a screen: components, layout, OKLCH theming, and the 5 ADHD-first flow principles.'],
  ['sigrid-new-app', 'Start an app, a prototype or a mockup from an empty folder.'],
  ['sigrid-theme', 'OKLCH single-seed colours, harmonies, light and dark, corners, density, typography, sensory profile, words.'],
  ['sigrid-review', 'Run the checks, fix what they find, and review a screen against Sigrid’s design laws.'],
  ['sigrid-audit', 'Run the unified adherence scorecard across R1–R14, OKLCH theme contrast, scale/RTL hygiene, and ADHD flow principles.'],
]

const LOOK: readonly (readonly [string, React.ReactNode])[] = [
  ['Themes & palettes', <>Pick a generic theme (<Code>extendTheme</Code>) or a single-seed palette (<Code>colorPalette</Code>). The engine works out every token in light and dark and holds the contrast. <Code>sigrid-colors</Code> prints what a colour gives before it is chosen.</>],
  ['Light and dark', <>Three commands of the palette, the same in every app: <Code>applyKeptScheme</Code> in the entry file, <Code>useSchemeCommands</Code> inside <Code>CommandsProvider</Code>. No switch is drawn.</>],
  ['Typography', <>Seven sizes and three weights, through <Code>Text</Code> and <Code>Heading</Code>. The fonts are <Code>applyFont</Code> and <Code>applyHeadingFont</Code>.</>],
  ['Spacing and corners', <>A 4px grid through the layout parts (<Code>Column</Code>, <Code>Cluster</Code>, <Code>Grid</Code>); the density is <Code>applyDensity</Code>, the corners the theme’s <Code>shape</Code>.</>],
  ['Motion', <>Off until the person turns it on, kept between visits: <Code>useKeptMotion</Code>, <Code>MotionProvider</Code>, <Code>MotionChoice</Code>. Opt-in tactile cues (<Code>Button morph</Code>/<Code>pop</Code>, <Code>Switch bouncy</Code>, <Code>SpeedDial</Code>, <Code>origin</Code> expand) follow the same registry and settle calmly in Calm/Minimal and reduced motion.</>],
  ['Sound', <>Off until the person turns it on: <Code>useKeptSound</Code>, <Code>InteractionSound</Code>, <Code>SoundSettings</Code>. Sounds answer what a command does; none is played by hand.</>],
]

type AgentsTab = 'start' | 'cli' | 'reference'
type Harness = 'claude' | 'antigravity' | 'codex' | 'opencode' | 'other'

function agentsTabForHash(hash: string): AgentsTab {
  if (hash === 'agents-lookup' || hash === 'agents-checks') return 'cli'
  if (hash === 'agents-others' || hash === 'agents-look') return 'reference'
  return 'start'
}

export function AgentsView({ activeHash = '' }: { activeHash?: string }) {
  const [tab, setTab] = React.useState<AgentsTab>(() => agentsTabForHash(activeHash))
  const [mode, setMode] = React.useState<'new' | 'existing'>(() => (activeHash === 'agents-existing' ? 'existing' : 'new'))
  const [harness, setHarness] = React.useState<Harness>('claude')

  React.useEffect(() => {
    if (activeHash) {
      setTab(agentsTabForHash(activeHash))
      if (activeHash === 'agents-existing') setMode('existing')
      if (activeHash === 'agents-start') setMode('new')
    }
  }, [activeHash])

  return (
    <Page
      title="For agents"
      lead={<>Everything a coding agent needs ships inside the package at the installed version — pick your starting point and harness below.</>}
    >
      <Tabs<AgentsTab> value={tab} onValueChange={setTab} className="gap-6">
        <TabsList
          aria-label="Agent guide sections"
          className="w-full flex-nowrap overflow-x-auto border-b border-line pb-2 [scrollbar-width:none]"
        >
          <TabsTrigger value="start" className="shrink-0 whitespace-nowrap">Quick start</TabsTrigger>
          <TabsTrigger value="cli" className="shrink-0 whitespace-nowrap">CLI &amp; checks</TabsTrigger>
          <TabsTrigger value="reference" className="shrink-0 whitespace-nowrap">Package &amp; look API</TabsTrigger>
        </TabsList>

        <TabsContent value="start" className="space-y-4">
          {tab === 'start' ? (
            <>
              <Section
                id={mode === 'new' ? 'agents-start' : 'agents-existing'}
                icon={mode === 'new' ? 'plus' : 'package'}
                title="1. Choose your starting point"
                note="Pick whether you are scaffolding a new project or adding Sigrid to an existing app."
              >
                <div className="max-w-3xl">
                  <Column gap="md">
                    <ToggleGroup
                      aria-label="Project starting point"
                      value={mode}
                      onValueChange={(value) => { if (value === 'new' || value === 'existing') setMode(value) }}
                    >
                      <ToggleGroupItem value="new">New app</ToggleGroupItem>
                      <ToggleGroupItem value="existing">Existing app</ToggleGroupItem>
                    </ToggleGroup>

                    {mode === 'new' ? (
                      <>
                        <Snippet label="Scaffold a wired starter" text={NEW_APP} />
                        <Snippet label="Copy-ready prompt for your agent" text={PROMPT_NEW} />
                        <Text as="p" variant="soft">
                          Prefer laying out screens visually first? Use the <a className="text-accent underline" href="builder.html" target="_blank" rel="noreferrer">app editor</a> and export — it produces the same wired project.
                        </Text>
                      </>
                    ) : (
                      <>
                        <Snippet label="Install the release package" text={EXISTING} />
                        <Snippet label="Add two lines to AGENTS.md or CLAUDE.md" text={ONE_LINE} />
                        <Snippet label="Copy-ready prompt for a new screen" text={PROMPT_SCREEN} />
                      </>
                    )}
                  </Column>
                </div>
              </Section>

              <Section
                id="agents-claude"
                icon="ai"
                title="2. Connect your agent harness"
                note="Pick your agent to see only the install command you need. The plugin bundles five version-matched skills."
              >
                <div className="max-w-3xl">
                  <Column gap="md">
                    <ToggleGroup
                      aria-label="Agent harness"
                      value={harness}
                      onValueChange={(value) => {
                        if (value === 'claude' || value === 'antigravity' || value === 'codex' || value === 'opencode' || value === 'other') {
                          setHarness(value)
                        }
                      }}
                      className="flex-wrap"
                    >
                      <ToggleGroupItem value="claude">Claude Code</ToggleGroupItem>
                      <ToggleGroupItem value="antigravity">Antigravity</ToggleGroupItem>
                      <ToggleGroupItem value="codex">Codex</ToggleGroupItem>
                      <ToggleGroupItem value="opencode">OpenCode</ToggleGroupItem>
                      <ToggleGroupItem value="other">Cursor / Other</ToggleGroupItem>
                    </ToggleGroup>

                    {harness === 'claude' ? (
                      <>
                        <Snippet label="Claude Code plugin install" text={PLUGIN_CLAUDE} />
                        <Snippet label="Optional: auto-enable in .claude/settings.json" text={SETTINGS_CLAUDE} />
                      </>
                    ) : harness === 'antigravity' ? (
                      <Snippet label="Antigravity plugin install" text={PLUGIN_AGY} />
                    ) : harness === 'codex' ? (
                      <Snippet label="Codex plugin install" text={PLUGIN_CODEX} />
                    ) : harness === 'opencode' ? (
                      <Snippet label="OpenCode plugin install" text={PLUGIN_OPENCODE} />
                    ) : (
                      <Snippet label="Add to AGENTS.md or system prompt" text={ONE_LINE} />
                    )}
                  </Column>
                </div>
              </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="cli" className="space-y-4">
          {tab === 'cli' ? (
            <>
              <Section id="agents-lookup" icon="search" title="Look up, never guess" note="The catalogue is generated from source at every build. Ask it before writing a component name, prop, or icon.">
                <div className="max-w-3xl">
                  <Column gap="md">
                    <Snippet label="In the app's folder" text={LOOKUP} />
                    <Text as="p" variant="soft">Search icons by meaning in English or Italian, or browse them visually in the <See view="icons">Icons navigator</See>.</Text>
                  </Column>
                </div>
              </Section>
              <Section id="agents-checks" icon="check" title="The agent checks its own work" note="Three commands return an exit code so an agent verifies and repairs its own output.">
                <div className="max-w-3xl">
                  <Column gap="md">
                    <Snippet label="After every change" text={CHECKS} />
                    <Text as="p" variant="soft">
                      Still verify by eye: states, continuity across views, hierarchy, and the five flows in <See view="adhd-flows">ADHD in practice</See>, <See view="foundations" id="colors-generator">Themes &amp; Colors</See>, and <See view="guidelines">Rules R1–R14</See>.
                    </Text>
                  </Column>
                </div>
              </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="reference" className="space-y-4">
          {tab === 'reference' ? (
            <>
              <Section id="agents-others" icon="terminal" title="Bundled agent files & skills" note="Every file ships inside `node_modules/@acaprino/sigrid` with no remote fetch required.">
                <Column gap="lg">
                  <Terms items={SKILLS} />
                  <Terms items={READS} />
                </Column>
              </Section>
              <Section id="agents-look" icon="appearance" title="The look is set by functions" note="An app writes no class, no style, and no stylesheet. Its theme, type, density, motion, and sound come from one `src/look.ts` file.">
                <Terms items={LOOK} />
                <Text as="p" variant="soft">Explore the live controls in <See view="foundations">Color</See>.</Text>
              </Section>
            </>
          ) : null}
        </TabsContent>
      </Tabs>
    </Page>
  )
}
