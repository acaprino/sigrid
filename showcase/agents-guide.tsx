// The «For agents» view of the showcase: how to use Sigrid with a coding agent or a harness (Claude Code, Codex,
// Cursor, any agent that reads AGENTS.md), from an empty folder to a checked app. It says in steps what AGENTS.md and
// the README's «For coding agents» say; every command is drawn with a button that copies it, and the version in the
// commands is the one this showcase was built from (package.json), never a copy. When one of those files changes,
// change it here too.
import * as React from 'react'
import pkg from '../package.json'
import { Card, Column, Text } from '../src/primitives'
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

const NEW_APP = `npx --yes --package ${TARBALL} sigrid-new my-app --name "My app" --color '#00857a'
cd my-app
npm install
npm run dev`

const PLUGIN = `/plugin marketplace add acaprino/sigrid
/plugin install sigrid@sigrid`

const SETTINGS = `{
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

const LOOKUP = `npx --no sigrid-catalog Button            # a component: its entry, its props, its comment
npx --no sigrid-catalog applyKeptScheme   # a function or a hook: how it is called
npx --no sigrid-catalog --icons           # every name Icon draws
npx --no sigrid-catalog --search-icons "prova di pagamento"  # search icons by meaning
npx --no sigrid-colors '#00857a'          # what a colour gives as the app's colour`

const READS: readonly (readonly [string, React.ReactNode])[] = [
  ['AGENTS.md', 'How to start an app, how to set its look, how to build a screen, the rules broken most often, the two checks. Written for the version installed.'],
  ['agents/catalog.json', 'Every component with its props, every function and hook with how it is called, every icon name: written from the source, so it cannot fall behind it.'],
  ['agents/starter', 'A whole project, wired: the look in one file, the frame, the commands, light and dark, motion, sound, Undo. It is what sigrid-new writes.'],
  ['agents/examples', 'Whole apps to start from. In wallet.tsx, follow a payment from review to receipt. In trails.tsx, select different days while the week stays in view.'],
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
  ['Colours', <>One colour of the app’s own, given to <Code>colorTheme</Code>. The engine works out every token from it in light and in dark and holds the contrast. <Code>sigrid-colors</Code> prints what a colour gives before it is chosen.</>],
  ['Light and dark', <>Three commands of the palette, the same in every app: <Code>applyKeptScheme</Code> in the entry file, <Code>useSchemeCommands</Code> inside <Code>CommandsProvider</Code>. No switch is drawn.</>],
  ['Typography', <>Seven sizes and three weights, through <Code>Text</Code> and <Code>Heading</Code>. The fonts are <Code>applyFont</Code> and <Code>applyHeadingFont</Code>.</>],
  ['Spacing and corners', <>A 4px grid through the layout parts (<Code>Column</Code>, <Code>Cluster</Code>, <Code>Grid</Code>); the density is <Code>applyDensity</Code>, the corners the theme’s <Code>shape</Code>.</>],
  ['Motion', <>Off until the person turns it on, kept between visits: <Code>useKeptMotion</Code>, <Code>MotionProvider</Code>, <Code>MotionChoice</Code>.</>],
  ['Sound', <>Off until the person turns it on: <Code>useKeptSound</Code>, <Code>InteractionSound</Code>, <Code>SoundSettings</Code>. Sounds answer what a command does; none is played by hand.</>],
]

export function AgentsView() {
  return (
    <Page title="For agents" lead={<>Sigrid is made to be used by a coding agent. Everything the agent needs comes inside the package, at the version the app has installed: nothing is fetched from a site, and no server has to run. These are the steps for Claude Code, for Codex, Cursor and any agent that reads <Code>AGENTS.md</Code>, and for a harness of your own.</>}>
      <Section id="agents-start" icon="plus" title="Start from nothing" note="One command writes a whole app: the look in one file, the frame, the commands and their palette, light and dark, motion and sound as the person's choice, Undo, and the two checks set up. It also writes an `AGENTS.md` and a `CLAUDE.md`, so whichever agent opens the folder is sent to the toolkit's instructions with nothing installed.">
        <div className="max-w-3xl"><Column gap="md">
          <Snippet label="A new app" text={NEW_APP} />
          <Snippet label="The prompt to give the agent" text={PROMPT_NEW} />
          <Text as="p" variant="soft">To lay the screens out by hand first, use the <a className="text-accent underline" href="builder.html" target="_blank" rel="noreferrer">app editor</a> and export: the export is the same project, with the same instructions and checks inside.</Text>
        </Column></div>
      </Section>
      <Section id="agents-existing" icon="package" title="In an app that exists" note="Install the package of a release, then tell the agent where the instructions are. The plugin works with Claude Code, Antigravity, Codex and OpenCode; with any other agent, two lines in the app's own `AGENTS.md` do.">
        <div className="max-w-3xl"><Column gap="md">
          <Snippet label="Install the toolkit" text={EXISTING} />
          <Snippet label="AGENTS.md or CLAUDE.md of the app" text={ONE_LINE} />
          <Snippet label="The prompt for a new screen" text={PROMPT_SCREEN} />
        </Column></div>
      </Section>
      <Section id="agents-claude" icon="ai" title="Agent plugin (Claude Code, Antigravity, Codex, OpenCode)" note="One plugin brings five short skills. Each one sends the agent to the toolkit's own files at the version installed, so a skill never falls behind the code.">
        <div className="max-w-3xl"><Column gap="md">
          <Snippet label="Claude Code" text={PLUGIN} />
          <Snippet label=".claude/settings.json of the app" text={SETTINGS} />
          <Snippet label="Antigravity" text={PLUGIN_AGY} />
          <Snippet label="Codex" text={PLUGIN_CODEX} />
          <Snippet label="OpenCode" text={PLUGIN_OPENCODE} />
          <Terms items={SKILLS} />
        </Column></div>
      </Section>
      <Section id="agents-others" icon="terminal" title="Cursor and other agents" note="No plugin is needed. An agent that reads `AGENTS.md` at the root of the project finds the two lines above, or the file `sigrid-new` wrote, and follows them to `node_modules/@acaprino/sigrid/AGENTS.md`. A harness of your own puts the same two lines in its system prompt, and can read `llms.txt` for the index.">
        <Terms items={READS} />
      </Section>
      <Section id="agents-lookup" icon="search" title="Look up, never guess" note="The catalogue is written from the source at every build. An agent asks it for a name before it writes one: a prop that is not there does not exist.">
        <div className="max-w-3xl"><Snippet label="In the app's folder" text={LOOKUP} /></div>
        <Text as="p" variant="soft">Search by meaning in English or Italian. Use the <See view="icons">Icons navigator</See> to preview the same results.</Text>
      </Section>
      <Section id="agents-look" icon="appearance" title="The look is set by functions" note="An app writes no class, no style and no stylesheet. Its colours, type, spacing, motion and sounds come from one constant in `src/look.ts`, given to functions of the toolkit in the entry file.">
        <Terms items={LOOK} />
        <Text as="p" variant="soft">The live versions are in <See view="foundations">Foundations</See>.</Text>
      </Section>
      <Section id="agents-checks" icon="check" title="The agent checks its own work" note="Three commands end with an exit code, so an agent runs them and corrects itself. `sigrid-audit` runs the unified scorecard (tokens, OKLCH theme contrast, scale/RTL, ADHD flow rules, plus optional browser checks); `sigrid-check` reads sources; `sigrid-look` opens pages in a browser and measures what was drawn.">
        <div className="max-w-3xl"><Column gap="md">
          <Snippet label="After every change" text={CHECKS} />
          <Text as="p" variant="soft">What no command sees is still looked at: states, continuity across views, screen hierarchy, and the 5 ADHD flows. See <See view="foundations" id="colors-generator">Colors generator</See>, <See view="adhd-flows">ADHD in practice</See>, and <See view="guidelines">Guidelines</See>.</Text>
        </Column></div>
      </Section>
    </Page>
  )
}
