// The sections of the gallery for the terminal (`./terminal`: xterm.js) and the code view (`./code`: CodeMirror 6). The
// program the terminal runs is made up here: a few lines of colour and a prompt that answers what is typed.
import * as React from 'react'
import { Button, Cluster, Select, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { OverviewStrip, Terminal, findWebLinks, textExtent, type OverviewMark, type TerminalBufferView, type TerminalHandle } from '../src/terminal'
import { CodeBox, CodeView, FileChangesReview, codeLanguageOf, type CodeBoxItem, type CodeViewHandle } from '../src/code'
import { fileChanges } from './demos/file-changes'
import { applyTheme, extendTheme, themeSpec, type ThemeDef, type ThemeScheme } from '../src'
import { Code, Row, Section, See } from './parts'

const ESC = String.fromCharCode(27)
const sgr = (...codes: number[]) => `${ESC}[${codes.join(';')}m`
const RESET = sgr(0)
const NAMES = ['black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white']
/** Fonts to show the choice with: families a machine has by itself, no file is loaded. The serif one is here only because the change is plain to see. */
const FONTS = [
  { value: 'toolkit', label: 'The toolkit\'s (--font-mono)' },
  { value: '"Courier New", Courier', label: 'Courier New' },
  { value: 'Consolas, "DejaVu Sans Mono"', label: 'Consolas, DejaVu Sans Mono' },
  { value: 'Georgia, serif', label: 'Georgia (a serif, to see the change)' },
  { value: 'A font nobody has', label: 'A name the machine lacks' },
]
const PROMPT = `${sgr(1, 32)}sigrid${RESET}:${sgr(1, 34)}~/app${RESET}$ `

/** What the made-up program prints first: the sixteen colours, the weights, a link and a line that is an error. */
const GREETING = [
  `${sgr(1)}Sigrid terminal${RESET}  the colours are the page's tokens`,
  NAMES.map((name, at) => `${sgr(30 + at)}${name.padEnd(8)}${RESET}`).join(' '),
  NAMES.map((name, at) => `${sgr(90 + at)}${name.padEnd(8)}${RESET}`).join(' '),
  `${sgr(1)}bold${RESET} ${sgr(2)}dim${RESET} ${sgr(3)}italic${RESET} ${sgr(4)}underline${RESET} ${sgr(7)}inverse${RESET}`,
  `docs at https://github.com/acaprino/sigrid (a press opens it through the app)`,
  `${sgr(31)}error${RESET}: this line is marked on the strip at the right`,
  '',
].join('\r\n')

/** The lines of output, enough to scroll. */
const OUTPUT = Array.from({ length: 80 }, (_, i) => (i % 17 === 5 ? `${sgr(31)}error${RESET}: step ${i + 1} failed, retrying` : `${sgr(2)}${String(i + 1).padStart(3, '0')}${RESET}  compiled module ${i + 1}${i % 3 === 0 ? ' ' + 'ok'.repeat(i % 7) : ''}`)).join('\r\n')

export function Terminals({ overview = false }: { overview?: boolean }) {
  const terminal = React.useRef<TerminalHandle>(null)
  const terminalId = React.useId()
  const typed = React.useRef('')
  const [size, setSize] = React.useState('')
  const [opened, setOpened] = React.useState('')
  const [buffer, setBuffer] = React.useState<TerminalBufferView | null>(null)
  const [tick, setTick] = React.useState(0)
  const [readOnly, setReadOnly] = React.useState(false)
  const [keys, setKeys] = React.useState('')
  const [font, setFont] = React.useState('toolkit')
  // The program: it greets, and answers a line with the line.
  React.useEffect(() => {
    const first = window.setTimeout(() => terminal.current?.write(`${GREETING}\r\n${OUTPUT}\r\n${PROMPT}`), 50)
    return () => window.clearTimeout(first)
  }, [])
  const answer = (data: string) => {
    for (const char of data) {
      if (char === '\r') {
        const line = typed.current
        typed.current = ''
        terminal.current?.write(`\r\n${line ? `you typed: ${sgr(33)}${line}${RESET}\r\n` : ''}${PROMPT}`)
      } else if (char === '\x7f') {
        if (typed.current) {
          typed.current = typed.current.slice(0, -1)
          terminal.current?.write('\b \b')
        }
      } else if (char >= ' ') {
        typed.current += char
        terminal.current?.write(char)
      }
    }
  }
  const marks = React.useMemo<OverviewMark[]>(() => {
    if (!buffer) return []
    return Array.from({ length: buffer.length }, (_, i) => i).filter((i) => /^error/.test(buffer.line(i))).map((line) => ({ line, tone: 'destructive' as const }))
    // The strip is drawn again when the lines change (`tick`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buffer, tick])
  return (
    <Section
      id={overview ? "overview-strip" : "terminal"}
      title={overview ? "OverviewStrip" : "Terminal"}
      note={overview ? "The strip beside the terminal shows the full buffer. Drag the frame or use the arrow keys to reach another line. Coloured ticks mark errors." : (
        <>
          A terminal from the entry <Code>@acaprino/sigrid/terminal</Code> (xterm.js, with its fit addon; its own stylesheet comes with the part). The colours are not written anywhere: the ground, the ink, the cursor and the selection are the tokens of the page, the sixteen colours of ANSI are the text steps of the six tints in the scheme the ground says (black and white are the page's own grays), and all of it is read again when the theme, the scheme or the density changes. The font is <Code>--font-mono</Code>, after the families the app asks for with <Code>fontFamily</Code> (a choice of the person's, in the app's settings): the cells are measured again and the terminal fits its box again, and a name the machine lacks leaves the toolkit's font. The program is the app's: <Code>ref.write</Code> gives it output, <Code>onData</Code> says what was typed and <Code>onResize</Code> the size of the pseudo-terminal, at the first fit and at every change. The terminal keeps every key for the program and stops it there; the keys named by <Code>appKeys</Code> go on to the app's commands. An address of the text, or a hyperlink the program wrote, opens through <Code>onLinkOpen</Code>. <Code>OverviewStrip</Code> is a scroll bar by another face: the lines in miniature, a frame on the ones in sight, ticks on the lines the app marks.
        </>
      )}
    >
      <Row label={overview ? "Navigate the buffer" : "a live terminal"}>
        <div data-sample="terminal" className="flex w-full max-w-4xl flex-col gap-3">
          <Cluster>
            <Button variant="outline" size="sm" onClick={() => terminal.current?.clear()}>
              Clear
            </Button>
            <Button variant="outline" size="sm" onClick={() => terminal.current?.scrollToBottom()}>
              To the end
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setOpened(terminal.current?.getSelection() || 'nothing is selected')}>
              Read the selection
            </Button>
            <ToggleGroup aria-label="Input" value={readOnly ? 'read' : 'type'} onValueChange={(value) => setReadOnly(value === 'read')}>
              <ToggleGroupItem value="type">Type</ToggleGroupItem>
              <ToggleGroupItem value="read">Read only</ToggleGroupItem>
            </ToggleGroup>
            <Select aria-label="Font of the terminal" options={FONTS} value={font} onValueChange={setFont} />
          </Cluster>
          <div className="flex h-96 gap-1 rounded-md bg-paper">
            <Terminal
              ref={terminal}
              id={terminalId}
              aria-label="Shell of the app"
              className="min-w-0 flex-1"
              readOnly={readOnly}
              fontFamily={font === 'toolkit' ? undefined : font}
              onData={answer}
              onResize={(cols, rows) => setSize(`${cols} × ${rows}`)}
              onLinkOpen={(target) => setOpened(target)}
              appKeys={(event) => (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'k'}
              onBufferChange={(view) => {
                setBuffer(view)
                setTick((n) => n + 1)
                setKeys(`${view.viewportY + 1}–${view.viewportY + view.rows} of ${view.length}`)
              }}
            />
            {buffer ? (
              <OverviewStrip
                aria-controls={terminalId}
                count={buffer.length}
                extent={(index) => textExtent(buffer.line(index))}
                viewport={{ start: buffer.viewportY, size: buffer.rows }}
                columns={Math.min(buffer.cols, 80)}
                marks={marks}
                revision={tick}
                onSeek={(line) => terminal.current?.scrollToLine(line)}
                className="my-1"
              />
            ) : null}
          </div>
          <p data-sample="terminal-state" className="text-xs text-ink-mute">
            Size: {size || '…'} · Lines in sight: {keys || '…'} · Last link or selection: {opened || 'none'}. Ctrl+Shift+K is the app's: the terminal leaves it alone. The address in the first lines is found by <Code>findWebLinks</Code>: {JSON.stringify(findWebLinks('docs at https://github.com/acaprino/sigrid (a press opens it)').map((link) => link.target))}.
          </p>
        </div>
      </Row>
    </Section>
  )
}

const TS = `import { readFileSync } from 'node:fs'

type Entry = { name: string; size: number }

/** The biggest entries of a folder listing. */
export function biggest(entries: Entry[], count = 3): Entry[] {
  return [...entries].sort((a, b) => b.size - a.size).slice(0, count)
}

const listing: Entry[] = JSON.parse(readFileSync('listing.json', 'utf8'))
console.log(biggest(listing).map((entry) => \`\${entry.name}: \${entry.size}\`).join('\\n'))
`
const RS = `use std::collections::HashMap;

/// Counts the words of a text.
fn count(text: &str) -> HashMap<&str, usize> {
    let mut seen = HashMap::new();
    for word in text.split_whitespace() {
        *seen.entry(word).or_insert(0) += 1;
    }
    seen
}

fn main() {
    let words = count("one two two three three three");
    println!("{:?}", words.get("three")); // Some(3)
}
`
const PY = `from dataclasses import dataclass

@dataclass
class Entry:
    name: str
    size: int

def biggest(entries: list[Entry], count: int = 3) -> list[Entry]:
    """The biggest entries of a listing."""
    return sorted(entries, key=lambda e: e.size, reverse=True)[:count]
`
const MD = `# Notes

A line of prose wraps at the width of the view, however long it grows, because prose is read and not scanned; code keeps its lines and scrolls.

- A list
- With **strong** words and a [link](https://example.com)

\`\`\`json
{ "a": [1, 2, 3] }
\`\`\`
`
const CSS = `.panel {
  display: grid;
  gap: var(--pad-sm);
  color: var(--color-ink);
}
`

const FILES = [
  { id: 'listing.ts', text: TS },
  { id: 'count.rs', text: RS },
  { id: 'entries.py', text: PY },
  { id: 'NOTES.md', text: MD },
  { id: 'panel.css', text: CSS },
] as const

export function CodeViews() {
  const [file, setFile] = React.useState<(typeof FILES)[number]['id']>('listing.ts')
  const [texts, setTexts] = React.useState<Record<string, string>>(() => Object.fromEntries(FILES.map((f) => [f.id, f.text])))
  const [edits, setEdits] = React.useState(0)
  const view = React.useRef<CodeViewHandle>(null)
  const [lines, setLines] = React.useState(true)
  const language = codeLanguageOf(file)
  return (
    <Section
      id="code"
      title="CodeView"
      note={
        <>
          A view for code, read-only or editable, from the entry <Code>@acaprino/sigrid/code</Code> (CodeMirror 6). Its theme is made from the page's tokens: the ink and the ground, the selection, the accent for the caret and for functions, and the status colours for the syntax (info for keywords, success for strings, warning for numbers, destructive for what is wrong, the muted ink for comments); it is made again when the scheme or the theme changes. The font is <Code>--font-mono</Code> at the size of code. The language comes from <Code>fileName</Code> and is loaded when a file of it is shown (CSS, HTML, JavaScript and TypeScript with their tags, JSON, Markdown, Python, Rust); prose wraps and code scrolls. Each file keeps its own undo steps and selection while it is away (<Code>docId</Code>). Tab moves the focus on unless <Code>tabIndents</Code> is set. Read-only is still selectable and searchable (Ctrl F).
        </>
      }
    >
      <See view="assemblies" id="file-changes-review">Review changes across files</See>
      <Row label="editable, by file">
        <div data-sample="code" className="flex w-full max-w-4xl flex-col gap-3">
          <Cluster wrap>
            <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <ToggleGroup aria-label="File" value={file} onValueChange={setFile}>
                {FILES.map((f) => (
                  <ToggleGroupItem key={f.id} value={f.id}>
                    {f.id}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            </div>
            <ToggleGroup aria-label="Line numbers" value={lines ? 'on' : 'off'} onValueChange={(value) => setLines(value === 'on')}>
              <ToggleGroupItem value="on">Line numbers</ToggleGroupItem>
              <ToggleGroupItem value="off">None</ToggleGroupItem>
            </ToggleGroup>
          </Cluster>
          <div className="h-80 rounded-md border border-line">
            <CodeView ref={view} className="h-full" fileName={file} value={texts[file] ?? ''} lineNumbers={lines} aria-label={`Source of ${file}`} onChange={(next) => { setTexts((now) => ({ ...now, [file]: next })); setEdits((n) => n + 1) }} />
          </div>
          <p data-sample="code-state" className="text-xs text-ink-mute">
            {language ? language.label : 'Plain text'} · {edits} {edits === 1 ? 'change' : 'changes'} · switch file and back: the undo steps of each stay.
          </p>
        </div>
      </Row>
      <Row label="read only">
        <div className="h-48 w-full max-w-4xl rounded-md border border-line">
          <CodeView className="h-full" fileName="count.rs" value={RS} readOnly aria-label="Count, a file that cannot be changed" />
        </div>
      </Row>
      <Row label="the same text, wrapped">
        <div className="flex w-full max-w-4xl flex-col gap-2">
          <p className="text-xs text-ink-mute">Long lines wrap at the width of the view when asked for: <Code>wrap</Code>.</p>
          <div className="h-32 rounded-md border border-line">
            <CodeView className="h-full" fileName="NOTES.md" value={MD} readOnly wrap aria-label="Notes, wrapped" />
          </div>
        </div>
      </Row>
    </Section>
  )
}

const BOX_SNIPPET = `import { colorPalette, applyTheme } from '@acaprino/sigrid'

// Derive all semantic tokens from one brand seed in OKLCH.
const theme = colorPalette({ id: 'studio', label: 'Studio', color: '#00857a' })
applyTheme(document.documentElement, { theme, scheme: 'light' })

export function formatSummary(count: number, label = 'items'): string {
  const safe = Math.max(0, Math.round(count))
  return \`\${safe} \${label} ready for review across all active workspaces\`
}`

const BOX_DIFF_SOURCE = `export function retryDelay(attempt: number): number {
  const base = 250
  return base * attempt
  const jitter = Math.round(Math.random() * 120)
  return Math.min(8000, base * 2 ** attempt + jitter)
}`

const BOX_UNIFIED_DIFF = `diff --git a/src/cache.ts b/src/cache.ts
--- a/src/cache.ts
+++ b/src/cache.ts
@@ -12,5 +12,6 @@ export function readCache(key: string) {
-  return store.get(key) ?? null
+  const entry = store.get(key)
+  if (!entry || entry.expiresAt < Date.now()) return null
+  return entry.value
 }`

const BOX_TABS: readonly CodeBoxItem[] = [
  {
    id: 'app',
    label: 'App.tsx',
    fileName: 'src/App.tsx',
    code: `import { CodeBox } from '@acaprino/sigrid/code'\n\nexport function Snippet({ source }: { source: string }) {\n  return <CodeBox fileName="src/main.ts" code={source} lineNumbers />\n}`,
    highlightLines: [4],
  },
  {
    id: 'rust',
    label: 'count.rs',
    fileName: 'src/count.rs',
    code: RS,
  },
  {
    id: 'css',
    label: 'panel.css',
    fileName: 'src/panel.css',
    code: CSS,
  },
  {
    id: 'json',
    label: 'sigrid.json',
    fileName: 'sigrid.json',
    code: `{\n  "theme": "dreamdiver",\n  "harmony": "monochromatic",\n  "lineNumbers": true\n}`,
  },
]

const BOX_LONG = [
  '// Long snippet to verify maxHeight capping with «Show all» / «Show less».',
  ...Array.from(
    { length: 22 },
    (_, i) => `export const step${i + 1} = { id: 'step-${i + 1}', retries: ${(i % 3) + 1}, ready: ${i % 2 === 0} }`,
  ),
].join('\n')

/** A theme's own colours of code (`look.syntax`), by scheme: the roles it leaves out keep the toolkit's. */
const OWN_SYNTAX: NonNullable<ThemeDef['syntax']> = {
  // design-check-ignore-next-line color-value: a theme's own colours of code, the example of `look.syntax`
  light: { keyword: '#7c3aed', string: '#0f766e', number: '#b45309', comment: '#64748b', function: '#2563eb', type: '#be185d' },
  // design-check-ignore-next-line color-value: a theme's own colours of code, the example of `look.syntax`
  dark: { keyword: '#c4b5fd', string: '#5eead4', number: '#fcd34d', comment: '#94a3b8', function: '#93c5fd', type: '#f9a8d4' },
}
const OWN_SYNTAX_THEME = themeSpec(extendTheme('ashfall', { id: 'ashfall-own-code', label: 'Ashfall, own code colours', look: { syntax: OWN_SYNTAX } }))
const OWN_SYNTAX_SNIPPET = `import { extendTheme } from '@acaprino/sigrid'

// The colours of code are the theme's: absent, made from it (info, success, warning, the accent, the muted ink).
// Given, each role is moved as little as it takes to read at 4.5:1 on the page and on the ground of code.
export const THEME = extendTheme('ashfall', {
  id: 'studio',
  label: 'Studio',
  look: {
    syntax: ${JSON.stringify(OWN_SYNTAX, null, 2).replace(/"(\w+)":/g, '$1:').replace(/"/g, "'").replace(/\n/g, '\n    ')},
  },
})
`

/** The scheme of the page, followed when it changes. */
function usePageScheme(): ThemeScheme {
  const read = (): ThemeScheme => (document.documentElement.getAttribute('data-scheme') === 'dark' ? 'dark' : 'light')
  const [scheme, setScheme] = React.useState<ThemeScheme>(read)
  React.useEffect(() => {
    const observer = new MutationObserver(() => setScheme(read()))
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-scheme'] })
    return () => observer.disconnect()
  }, [])
  return scheme
}

/** A code box under a theme with its own colours of code, in the page's scheme. */
function OwnSyntaxBox({ animated }: { animated: boolean }) {
  const stage = React.useRef<HTMLDivElement>(null)
  const scheme = usePageScheme()
  React.useLayoutEffect(() => {
    if (stage.current) applyTheme(stage.current, { theme: OWN_SYNTAX_THEME, scheme })
  }, [scheme])
  return (
    <div ref={stage} data-sample="code-box-own-syntax" className="w-full max-w-3xl rounded-md bg-paper p-3 text-ink">
      <CodeBox fileName="src/theme.ts" code={OWN_SYNTAX_SNIPPET} lineNumbers animated={animated} />
    </div>
  )
}

export function FileChanges({ animated }: { animated?: boolean }) {
  return (
    <Section id="file-changes-review" title="File changes review"
      note="Review a retry policy across three files. Open each diff and mark the file as reviewed. The original files stay untouched.">
      <div className="w-full max-w-4xl">
        <FileChangesReview files={fileChanges} animated={animated} />
      </div>
    </Section>
  )
}

export function CodeBoxes({ animated = false }: { animated?: boolean }) {
  const [numbers, setNumbers] = React.useState(false)
  return (
    <Section
      id="code-box"
      title="CodeBox"
      note={
        <>
          A read-only snippet box from <Code>@acaprino/sigrid/code</Code> with lazy Lezer syntax highlighting (the same
          grammars and semantic token palette as <Code>CodeView</Code>), header chrome with always-visible{' '}
          <Code>CopyButton</Code>, optional line numbers, highlighted lines, diff marks (<Code>addedLines</Code> /{' '}
          <Code>removedLines</Code> or unified <Code>diff</Code>), multi-file tabs (<Code>items</Code>), soft-wrap
          toggle and expandable <Code>maxHeight</Code>. The colours of the syntax are the theme's: made from its tokens,
          or its own where it sets them (<Code>look.syntax</Code> in <Code>extendTheme</Code>, <Code>syntax</Code> in{' '}
          <Code>colorPalette</Code> or a <Code>ThemeDef</Code>), the same in a Markdown fence and in <Code>CodeView</Code>.
          {' '}<See view="assemblies" id="file-changes-review">Review changes across files</See>
        </>
      }
    >
      <Row label="line numbers, highlighted lines and wrap toggle">
        <div data-sample="code-box-main" className="w-full max-w-3xl">
          <CodeBox
            fileName="src/theme.ts"
            code={BOX_SNIPPET}
            lineNumbers
            highlightLines={[4, 5]}
            wrapToggle
            animated={animated}
          />
        </div>
      </Row>
      <Row label="diff marks (code + unified diff)">
        <div data-sample="code-box-diff" className="flex w-full max-w-3xl flex-col gap-3">
          <CodeBox
            fileName="src/retry.ts"
            code={BOX_DIFF_SOURCE}
            lineNumbers
            startLine={18}
            removedLines={[20]}
            addedLines={[21, 22]}
            animated={animated}
          />
          <CodeBox
            title="cache.diff"
            language="diff"
            code={BOX_UNIFIED_DIFF}
            animated={animated}
          />
        </div>
      </Row>
      <Row label="multi-file tabs">
        <div data-sample="code-box-tabs" className="w-full max-w-3xl">
          <CodeBox items={BOX_TABS} lineNumbers animated={animated} />
        </div>
      </Row>
      <Row label="a theme's own colours of code (look.syntax)">
        <OwnSyntaxBox animated={animated} />
      </Row>
      <Row label="height limit and contextual line numbers">
        <div data-sample="code-box-capped" className="w-full max-w-3xl">
          <CodeBox
            fileName="src/pipeline.ts"
            code={BOX_LONG}
            lineNumbers={numbers}
            contextualActions
            actions={<Button variant="ghost" size="xs" aria-pressed={numbers} onClick={() => setNumbers(!numbers)}>Lines</Button>}
            maxHeight={180}
            animated={animated}
          />
        </div>
      </Row>
    </Section>
  )
}
