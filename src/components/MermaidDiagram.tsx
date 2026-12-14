// A diagram written as text and drawn by Mermaid (flowcharts, sequences, states, Gantt charts…), and the plugin that
// draws a «```mermaid» fence of a Markdown text with it (`mermaidPlugin`, for `MarkdownBlocks plugins` and
// `MarkdownDocument plugins`). It has its own entry of the package (`./mermaid`), and Mermaid is the app's to install
// (an optional peer dependency: `npm install mermaid`): it is loaded when the first diagram is drawn, so an app
// without diagrams carries none of it.
// - The colours and the font are the page's: Mermaid's `base` theme is given the tokens as they resolve where the
//   diagram is (the ground, the ink, the lines, the quiet fills), and the diagram is drawn again when the look changes.
// - Mermaid draws in its `strict` security level: the text of a diagram is never run as HTML or script, and a click
//   in a diagram does nothing. Its drawing is the one place the toolkit puts markup it did not make into the page.
// - A text that is no diagram (still being typed, or wrong) shows `fallback` (the plugin passes the source as a code
//   box) under a line that says so; the last good drawing is not kept, so what is seen is what is written.
// - The drawing is an image for screen readers (`aria-label`, or the title the diagram gives itself); it scrolls
//   sideways when it is wider than its place, and it is left out of a `MarkdownDocument`'s search, which finds the
//   source.
import * as React from 'react'
import { isDarkColor, readColor, watchLook, type Hex } from '../internal/look'
import type { MarkdownPlugin } from '../internal/markdown'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { themeTokens } from '../theme-engine'
import { BASE_THEME } from '../themes'
import { useWords } from '../words'

export type MermaidDiagramProps = {
  /** The diagram, in Mermaid's language («flowchart LR\n  a --> b»). */
  code: string
  /** The name of the drawing for screen readers. Default: the toolkit's word («Diagram»). */
  'aria-label'?: string | undefined
  /** Shown when the text is no diagram, under a line that says so: the source, as the app shows code. */
  fallback?: React.ReactNode
  className?: string | undefined
}

/** What the tokens are when the page has not loaded the theme (a bare test page): the engine's baseline in light. */
const BASELINE = themeTokens(BASE_THEME, 'light').colors

/** Mermaid's `base` theme in the page's colours, read where `el` is. */
function diagramTheme(el: Element): Record<string, string | boolean> {
  const token = (name: keyof typeof BASELINE) => readColor(el, `--color-${name}`, BASELINE[name] as Hex).slice(0, 7)
  const paper = token('paper')
  const quiet = token('paper-2')
  const raised = token('raised')
  const ink = token('ink')
  const soft = token('ink-soft')
  const line = token('line')
  const edge = token('ink-mute')
  const view = el.ownerDocument.defaultView
  return {
    darkMode: isDarkColor(paper),
    background: paper,
    fontFamily: view?.getComputedStyle(el).fontFamily ?? 'sans-serif',
    fontSize: '14px',
    // The boxes: a quiet fill, the ink, an edge that is seen. The second and third kinds stay in the same family.
    primaryColor: quiet,
    primaryTextColor: ink,
    primaryBorderColor: edge,
    secondaryColor: raised,
    secondaryTextColor: ink,
    secondaryBorderColor: line,
    tertiaryColor: paper,
    tertiaryTextColor: ink,
    tertiaryBorderColor: line,
    mainBkg: quiet,
    nodeBorder: edge,
    clusterBkg: paper,
    clusterBorder: line,
    lineColor: soft,
    textColor: ink,
    titleColor: ink,
    edgeLabelBackground: paper,
    noteBkgColor: raised,
    noteTextColor: ink,
    noteBorderColor: line,
    actorBkg: quiet,
    actorBorder: edge,
    actorTextColor: ink,
    actorLineColor: soft,
    signalColor: soft,
    signalTextColor: ink,
    labelBoxBkgColor: quiet,
    labelBoxBorderColor: line,
    labelTextColor: ink,
    loopTextColor: ink,
    activationBkgColor: raised,
    activationBorderColor: edge,
  }
}

type Mermaid = (typeof import('mermaid'))['default']
let library: Promise<Mermaid> | null = null
/** Mermaid, loaded once, when the first diagram asks for it; a load that failed (the network) is tried again by the next diagram. */
const loadMermaid = (): Promise<Mermaid> =>
  (library ??= import('mermaid').then(
    (module) => module.default,
    (error: unknown) => {
      library = null
      throw error
    },
  ))

/** Mermaid keeps one configuration for the page: the diagrams are drawn one after the other, each with its own colours. */
let line: Promise<unknown> = Promise.resolve()
let drawn = 0

/** Draws `code` in the colours read where `el` is: the SVG as text, or null when the text is no diagram. */
function draw(el: Element, code: string): Promise<string | null> {
  const next = line.then(async () => {
    const mermaid = await loadMermaid()
    mermaid.initialize({ startOnLoad: false, securityLevel: 'strict', theme: 'base', themeVariables: diagramTheme(el), suppressErrorRendering: true })
    if (!code.trim() || !(await mermaid.parse(code, { suppressErrors: true }))) return null
    const id = `sigrid-diagram-${++drawn}`
    try {
      return (await mermaid.render(id, code)).svg
    } catch {
      // What Mermaid left in the page while it measured a drawing it could not finish.
      el.ownerDocument.getElementById(id)?.remove()
      el.ownerDocument.getElementById(`d${id}`)?.remove()
      return null
    }
  })
  line = next.catch(() => undefined)
  return next
}

/** How long the text rests before it is drawn again: while it is typed, most of what it is on the way is no diagram. */
const SETTLE_MS = 200

/** A diagram written in Mermaid's language, drawn in the page's colours. */
function MermaidDiagram({ code, 'aria-label': ariaLabel, fallback, className }: MermaidDiagramProps) {
  const words = useWords().diagram
  const root = React.useRef<HTMLDivElement>(null)
  /** The drawing of a text: `svg` null when the text is no diagram. Absent until the first one is tried. */
  const [result, setResult] = React.useState<{ code: string; svg: string | null } | null>(null)
  const [look, setLook] = React.useState(0)

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    return watchLook(el.ownerDocument, () => setLook((n) => n + 1))
  }, [])

  React.useEffect(() => {
    const el = root.current
    const view = el?.ownerDocument.defaultView
    if (!el || !view) return
    let live = true
    // The first drawing does not wait; a text that changes rests first.
    const timer = view.setTimeout(
      () => {
        draw(el, code).then(
          (svg) => { if (live) setResult({ code, svg }) },
          // Mermaid did not load (it is not installed, the network failed): the source stays.
          () => { if (live) setResult({ code, svg: null }) },
        )
      },
      result === null ? 0 : SETTLE_MS,
    )
    return () => {
      live = false
      view.clearTimeout(timer)
    }
    // `result` only says whether this is the first drawing; it must not start another.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, look])

  const svg = result?.svg ?? null
  const failed = result !== null && svg === null
  return (
    <div ref={root} data-slot="mermaid-diagram" data-state={result === null ? 'loading' : failed ? 'failed' : 'drawn'} className={cn('min-w-0', className)}>
      {svg !== null ? (
        <div
          role="img"
          aria-label={ariaLabel ?? words.label}
          tabIndex={0}
          data-find-skip=""
          data-slot="mermaid-diagram-drawing"
          className={cn('flex justify-center overflow-x-auto overscroll-x-contain rounded-md [&>svg]:h-auto [&>svg]:max-w-full [&>svg]:shrink-0', FOCUS_RING_INSET)}
          // Mermaid's own SVG, made in its `strict` security level (sanitised, no script, no handlers).
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <>
          {failed ? <p role="status" data-slot="mermaid-diagram-failed" className="mb-1 text-xs text-ink-mute">{words.failed}</p> : null}
          {fallback}
        </>
      )}
    </div>
  )
}

/** Draws the «```mermaid» fences of a Markdown text as diagrams: `<MarkdownBlocks plugins={[mermaidPlugin]} />`. */
const mermaidPlugin: MarkdownPlugin = {
  languages: ['mermaid'],
  render: ({ code, source }) => <MermaidDiagram code={code} fallback={source} />,
}

export { MermaidDiagram, mermaidPlugin }
