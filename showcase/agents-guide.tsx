// App setup, optional host integrations and CLI examples for the installed release.
import * as React from 'react'
import { REVIEW_PROMPT } from './canvas/prompt'
import pkg from '../package.json'
import { Card, Column, Select, Tabs, TabsContent, TabsList, TabsTrigger, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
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
const SCAFFOLD = `npm exec --yes --package=${TARBALL} -- sigrid-new my-app --name "My app" --color '#00857a'`
const NEW_APP = `${SCAFFOLD} &&
  cd ./my-app &&
  npm install &&
  npm run dev`

const PLUGIN_CLAUDE = `/plugin marketplace add acaprino/sigrid
/plugin install sigrid@sigrid`

const SETTINGS_CLAUDE = `{
  "extraKnownMarketplaces": { "sigrid": { "source": { "source": "github", "repo": "acaprino/sigrid" } } },
  "enabledPlugins": { "sigrid@sigrid": true }
}`

const PLUGIN_AGY = `mkdir ./sigrid-plugin &&
  curl -fL ${PLUGIN_ZIP} -o ./sigrid-plugin.zip &&
  unzip ./sigrid-plugin.zip -d ./sigrid-plugin &&
  agy plugin install ./sigrid-plugin`

const PLUGIN_CODEX = `codex plugin marketplace add acaprino/sigrid --ref v${pkg.version} &&
  codex plugin add sigrid@sigrid`

const PLUGIN_OPENCODE = `opencode plugin add 'github:acaprino/sigrid#v${pkg.version}::path:plugins/sigrid'`

const PROJECT_RULES = `Read the project instructions and AGENTS.md beside the installed @acaprino/sigrid/package.json.
Use npm exec --no -- sigrid-catalog Button to look up a component by name.
Use the installed check instructions. Verify the source folder and each changed page.
Keep reviews read-only. Report skipped checks and unverified states.`

const EXISTING = `npm install ${TARBALL}`
const CHECKS = 'npm run build && npm run audit && npm run look'

const PROMPT_NEW = `Build <describe the app and its users> with Sigrid.
Use a new or empty folder. Stop if any command fails.
${SCAFFOLD} && cd ./my-app && npm install
Read the generated AGENTS.md. Keep the providers and commands.
Replace the sample steps and update the browser routes.
Run ${CHECKS}. Report fixes and anything unverified.`

const PROMPT_SCREEN = `${PROJECT_RULES}
Add <describe the screen and main action> using existing Sigrid parts.
Keep shared controls in place. Follow one item across the change and build the app.`

const DIAGRAM_PROMPT = `Use sigrid-diagrams to document this repository. Follow one real feature from its entry point.
Draw the C4 context, containers, components of one container and code of one component in separate sigrid-diagram blocks.
Cite the file and symbol behind each connection. List gaps separately. Keep the repository unchanged.`

const APP_CHECKS = 'npm exec --no -- sigrid-audit --url http://localhost:5173/ --json'

const LOOKUP = [
  'npm exec --no -- sigrid-catalog Button useCommand ToastItem',
  'npm exec --no -- sigrid-catalog --search "Airbnb prenotazione" --json',
  'npm exec --no -- sigrid-catalog --search "Stripe pagamento fallito" --json',
  'npm exec --no -- sigrid-catalog Chat Inquiry ChainOfThought AgentSteering',
  'npm exec --no -- sigrid-catalog GenerativeSurface generativePlugin SIGRID_GENERATIVE GenerativeActions parseGenerativeProgram',
  'npm exec --no -- sigrid-catalog ThemePresetOverride --json',
  'npm exec --no -- sigrid-catalog --search-icons "prova di pagamento"',
  'npm exec --no -- sigrid-catalog --packs',
  // design-check-ignore-next-line color-value: CLI example for a brand seed
  "npm exec --no -- sigrid-colors '#00857a' --tone calm",
].join('\n')

const READS: readonly (readonly [string, React.ReactNode])[] = [
  ['AGENTS.md', 'Start here for the installed release. Read the instructions in the app first.'],
  ['llms.txt', 'Find the closest working example and the guide for the task.'],
  ['agents/catalog.json', 'Query imports, props, functions, types and icon names with sigrid-catalog.'],
  ['agents/discovery.json', 'Search patterns, UX flows, scenarios and app references in English or Italian with sigrid-catalog --search.'],
  ['agents/starter', 'The project written by sigrid-new, including the frame, palette, Undo and saved preferences.'],
  ['agents/examples', 'Follow a payment with SlideToConfirm and Button morph in wallet.tsx. See glass controls, pop toggles and SpeedDial in trails.tsx and farther.tsx, PIN feedback in signup.tsx and stable filters in errands.tsx.'],
  ['DESIGN.md', 'Rules R1–R15 and the base design tokens.'],
  ['docs/screen-rules.md', <>Choose feedback by what needs attention. <See view="guidelines" id="guidelines-feedback">Compare eight patterns</See></>],
  ['docs/patterns.md', <>Compare <See view="components" id="adaptive-details">theme defaults and overrides</See> and try <See view="components" id="pickers">responsive details</See>. Test keyboard focus, touch and validation.</>],
  ['docs/design-canvas.md', <>Compare examples, test apps and UX flows in <a href="canvas.html" className="text-accent underline" target="_blank" rel="noreferrer">Sigrid Canvas</a> at several sizes, themes and schemes, inspect an element, pin a comment on it, import Antidraw positions, review a selected frame over local MCP, and let an agent answer a comment. Lists what the file reveals.</>],
  ['docs/diagrams.md', <>Choose a notation and model for <See view="assemblies" id="diagram">Diagram</See> or a JSON block in Markdown.</>],
  ['docs/ai-documents.md', 'Agent Chat (ChainOfThought, live steering, HIL Inquiry & PermissionRequest), cited document review, standalone panels, fenced Chat prompts, allowed actions and host validation. Use /generative/core for the parser alone.'],
  ['docs/reference.md', 'Setup, public entries and theme options. Follow the links in the installed AGENTS.md for screen rules and checks.'],
]

const SKILLS: readonly (readonly [string, React.ReactNode])[] = [
  ['sigrid-new-app', 'Start a project or mockup in a new or empty folder.'],
  ['sigrid', 'Build or change screens using the installed catalogue and examples.'],
  ['sigrid-canvas', 'Match Antidraw layouts, compare frames of examples, apps and flows, and read and answer comments with a file or local MCP.'],
  ['sigrid-diagrams', 'Trace code and configuration, draw C4 or UML views and check the sources behind each connection.'],
  ['sigrid-theme', 'Choose colours, density, typography, row actions, summaries, icons, motion, sound and language.'],
  ['sigrid-native', 'Wrap the app in Tauri: the window, the system bars, the menus and the share sheet of each system.'],
  ['sigrid-review', 'Review a task at phone and desktop widths and rank usability findings.'],
  ['sigrid-audit', 'Report source, colour, layout, flow and browser results, including skipped checks.'],
]

const HOSTS = [
  { value: 'claude', label: 'Claude Code', snippet: PLUGIN_CLAUDE },
  { value: 'antigravity', label: 'Antigravity', snippet: PLUGIN_AGY },
  { value: 'codex', label: 'Codex', snippet: PLUGIN_CODEX },
  { value: 'opencode', label: 'OpenCode', snippet: PLUGIN_OPENCODE },
  { value: 'pi', label: 'Pi', snippet: 'pi install ./plugins/sigrid', note: 'Run from the root of a Sigrid checkout.' },
  { value: 'deepseek', label: 'DeepSeek Harness', snippet: 'dsh plugin --profile tui add "file:$PWD/plugins/sigrid"', note: 'Run from a Sigrid checkout with pnpm on PATH. Start dsh with the same profile.' },
  { value: 'hermes', label: 'Hermes Agent', snippet: 'hermes plugins install "file://$PWD#plugins/sigrid" --enable', note: 'Run from a committed Sigrid checkout. Hermes installs from Git.' },
  { value: 'other', label: 'Cursor / Other', snippet: PROJECT_RULES, note: 'Add these instructions to the project’s agent rules.' },
]

const LOOK: readonly (readonly [string, React.ReactNode])[] = [
  ['Themes & palettes', <>Pick a generic theme (<Code>extendTheme</Code>) or a single-seed palette (<Code>colorPalette</Code>). The engine works out every token in light and dark and holds the contrast. <Code>sigrid-colors</Code> prints what a colour gives before it is chosen.</>],
  ['Light and dark', <>Three commands of the palette, the same in every app: <Code>applyKeptScheme</Code> in the entry file, <Code>useSchemeCommands</Code> inside <Code>CommandsProvider</Code>. No switch is drawn.</>],
  ['Typography', <>Choose <Code>Heading</Code> size by role and level by outline. Use <Code>Text</Code> for prose and <Code>Text numeric</Code> for aligned values. The theme sets the type scale and faces.</>],
  ['Spacing and corners', <>A 4px grid through the layout parts (<Code>Column</Code>, <Code>Cluster</Code>, <Code>Grid</Code>); the density is <Code>applyDensity</Code>, the corners the theme’s <Code>shape</Code>.</>],
  ['Motion', <>Off until the person turns it on, kept between visits: <Code>useKeptMotion</Code>, <Code>MotionProvider</Code>, <Code>MotionChoice</Code>. Button morph and pop, Switch bouncy, SpeedDial and origin expansion follow the active preset and reduced-motion settings.</>],
  ['Sound', <>Off until the person turns it on: <Code>useKeptSound</Code>, <Code>InteractionSound</Code>, <Code>SoundSettings</Code>. Sounds answer what a command does; none is played by hand.</>],
]

type AgentsTab = 'start' | 'canvas' | 'cli' | 'reference'
function agentsTabForHash(hash: string): AgentsTab {
  if (hash === 'agents-canvas') return 'canvas'
  if (hash === 'agents-lookup' || hash === 'agents-checks') return 'cli'
  if (hash === 'agents-others' || hash === 'agents-diagrams' || hash === 'agents-look') return 'reference'
  return 'start'
}

export function AgentsView({ activeHash = '' }: { activeHash?: string }) {
  const [tab, setTab] = React.useState<AgentsTab>(() => agentsTabForHash(activeHash))
  const [mode, setMode] = React.useState<'new' | 'existing'>(() => (activeHash === 'agents-existing' ? 'existing' : 'new'))
  const [host, setHost] = React.useState(HOSTS[0]!)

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
      lead={<>Start with the instructions in your installed Sigrid package. The Canvas tab has a prompt for reviewing a design with or without the optional plugin.</>}
    >
      <Tabs<AgentsTab> value={tab} onValueChange={setTab} className="gap-6">
        <TabsList
          aria-label="Agent guide sections"
          className="w-full flex-nowrap overflow-x-auto border-b border-line pb-2 [scrollbar-width:none]"
        >
          <TabsTrigger value="start" className="shrink-0 whitespace-nowrap">Start</TabsTrigger>
          <TabsTrigger value="canvas" className="shrink-0 whitespace-nowrap">Canvas</TabsTrigger>
          <TabsTrigger value="cli" className="shrink-0 whitespace-nowrap">CLI &amp; checks</TabsTrigger>
          <TabsTrigger value="reference" className="shrink-0 whitespace-nowrap">Reference</TabsTrigger>
        </TabsList>

        <TabsContent value="start" className="space-y-4">
          {tab === 'start' ? (
            <>
              <Section
                id={mode === 'new' ? 'agents-start' : 'agents-existing'}
                icon={mode === 'new' ? 'plus' : 'package'}
                title="1. Choose your starting point"
                note={`These commands install v${pkg.version} from GitHub. Use a new or empty folder for a new app.`}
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
                        <Snippet label="Create the starter app (Bash)" text={NEW_APP} />
                        <Snippet label="Copy-ready prompt for your agent" text={PROMPT_NEW} />
                      </>
                    ) : (
                      <>
                        <Snippet label="Install the release package" text={EXISTING} />
                        <Text as="p" variant="soft">Reuse the starter’s Tailwind setup and providers. If the package is already installed, keep the project’s version.</Text>
                        <Snippet label="Add to AGENTS.md or CLAUDE.md" text={PROJECT_RULES} />
                        <Snippet label="Copy-ready prompt for a new screen" text={PROMPT_SCREEN} />
                      </>
                    )}
                  </Column>
                </div>
              </Section>

              <Section
                id="agents-claude"
                icon="ai"
                title="2. Connect your agent"
                note="Optional. Choose the host for installation instructions."
              >
                <div className="max-w-3xl">
                  <Column gap="md">
                    <Select
                      aria-label="Agent harness"
                      options={HOSTS}
                      value={host.value}
                      onValueChange={(id) => setHost(HOSTS.find((option) => option.value === id) ?? host)}
                    />
                    {host.note ? <Text as="p" variant="soft">{host.note}</Text> : null}
                    <Snippet label={host.value === 'other' ? 'Project instructions' : `Install for ${host.label}`} text={host.snippet} />
                    {host.value === 'claude' ? <Snippet label="Optional .claude/settings.json" text={SETTINGS_CLAUDE} /> : null}
                  </Column>
                </div>
              </Section>
            </>
          ) : null}
        </TabsContent>

        <TabsContent value="canvas" className="space-y-4">
          {tab === 'canvas' && <Section id="agents-canvas" icon="layers" title="From a frame to an agent"
            note="Work with a selection file or a local MCP server. Review the file for private text before sharing it.">
            <div className="max-w-3xl">
              <Column gap="md">
                <Text as="p">Open <a href="canvas.html" className="text-accent underline" target="_blank" rel="noreferrer">Sigrid Canvas</a>. Pick an example, app or flow, choose <strong>Comment</strong> and click the element to change. Under <strong>Agent handoff</strong>, choose <strong>Download selection</strong> and share the file with the review prompt.</Text>
                <Snippet label="Review a selection" text={REVIEW_PROMPT} />
                <Terms items={[
                  ['Antidraw canvas.json', 'Open Antidraw layout to review positions and dimensions of matching screens. Unmatched screens are skipped.'],
                  ['sigrid-canvas.json', 'The source, the geometry of every frame, the selected screen and its open comments. For local MCP setup, read docs/design-canvas.md.'],
                  ['Private data', 'A comment on an element adds its markup to the file, with the text on screen and the values typed in form fields. Password, hidden and card fields are left out. Use sample data and read the file before sharing it.'],
                  ['Live checks', 'Select Interact to test the example. Confirm the result at each size before recommending a source change.'],
                  ['Resolved by an agent', 'After making and checking a change you asked for, an agent can resolve that comment over local MCP. It can dismiss one you agreed needs no change. A comment you rewrote since is refused. Canvas reads the reply from a file it keeps in sync, or from Read answers from a file. Undo reopens it.'],
                ]} />
              </Column>
            </div>
          </Section>}
        </TabsContent>

        <TabsContent value="cli" className="space-y-4">
          {tab === 'cli' ? (
            <>
              <Section id="agents-lookup" icon="search" title="Find imports, props and icons" note="Use the catalogue from the version installed in your app to find the exact import, props or icon.">
                <div className="max-w-3xl">
                  <Column gap="md">
                    <Snippet label="In the app's folder" text={LOOKUP} />
                    <Text as="p" variant="soft">Document a checkout with <See view="assemblies" id="diagram">21 diagram examples</See>. Choose a question and open <strong>Use this example</strong> for Markdown, React or a Codex prompt.</Text>
                    <Text as="p" variant="soft">Search icons by meaning in English or Italian, or browse them visually in the <See view="icons">Icons navigator</See>.</Text>
                  </Column>
                </div>
              </Section>
              <Section id="agents-checks" icon="check" title="Verify the changed pages" note="The audit includes sigrid-check. The browser check measures configured pages at 390px and 1440px in light and dark.">
                <div className="max-w-3xl">
                  <Column gap="md">
                    <Snippet label="Starter app" text={CHECKS} />
                    <Snippet label="Existing app with a dev server on port 5173" text={APP_CHECKS} />
                    <Text as="p" variant="soft">
                      Review the URLs and configured server command first. If supported, add <Code>--no-serve</Code> to prevent automatic startup. Use <Code>--look</Code> for configured pages or repeat <Code>--url</Code> for specific pages.
                      Check <Code>files</Code>, <Code>scorecard["browser-look"].status</Code> and the measured views in <Code>browser</Code>.
                      On v0.0.34, run <Code>sigrid-look --json</Code> separately and verify that the intended page loaded.
                      Use disposable test data for interactions. Measure open dialogs with <Code>auditPage</Code> from <Code>@acaprino/sigrid/page-audit</Code>.
                      On v0.0.34, see <Code>bin/page-audit.d.mts</Code> for its types.
                    </Text>
                    <Text as="p" variant="soft">
                      Review focus, hierarchy and continuity across views. See <See view="adhd-flows">ADHD in practice</See>, <See view="foundations" id="themes-colors">Themes &amp; Colors</See>, and <See view="guidelines">Rules R1–R15</See>.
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
              <Section id="agents-others" icon="terminal" title="Plugin skills and package files" note="The optional plugin supplies the skills. Your installed version of Sigrid supplies the package files and guides.">
                <Column gap="lg">
                  <Terms items={SKILLS} />
                  <Terms items={READS} />
                </Column>
              </Section>
              <Section id="agents-diagrams" icon="structure" title="Document a repository"
                note="Start with a user action, then follow it through the implementation. Use the same feature at each level of detail.">
                <div className="max-w-3xl">
                  <Column gap="md">
                    <Snippet label="Four C4 views with source references" text={DIAGRAM_PROMPT} />
                    <Text as="p" variant="soft">Use the <Code>sigrid-diagrams</Code> skill when available. Compare the result with the <See view="assemblies" id="diagram">21 example diagrams</See> and check each cited call in the code.</Text>
                  </Column>
                </div>
              </Section>
              <Section id="agents-look" icon="appearance" title="The look is set by functions" note="Start with src/look.ts in the starter. Check the icon provider and frame when switching themes.">
                <Terms items={LOOK} />
                <Text as="p" variant="soft">Explore the live controls in <See view="foundations" id="themes-colors">Themes &amp; Colors</See>.</Text>
              </Section>
            </>
          ) : null}
        </TabsContent>
      </Tabs>
    </Page>
  )
}
