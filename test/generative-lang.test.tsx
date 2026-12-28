// Unit and accessible component contract tests for `@acaprino/sigrid/generative` (`src/internal/generative-lang.ts`
// and `src/assemblies/generative-ui.tsx`): streaming parser tolerance, forward references, schema validation, security
// bounds (prototype keys, cycles, depth/node/size caps), R3/R4/ADHD structural normalization, system prompt generation,
// form validation after gesture, `ConfirmDialog` gating, `Chat` fenced streaming via `generativePlugin`, and Italian words.
import * as React from 'react'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, WordsProvider } from '../src'
import { Chat } from '../src/assemblies'
import { ComboChart, Heatmap, Treemap } from '../src/chart'
import { Diagram, createDiagramPlugin, type DiagramModel } from '../src/graph'
import {
  GenerativeSurface,
  MAX_GENERATIVE_CHARS,
  MAX_GENERATIVE_DEPTH,
  SIGRID_GENERATIVE,
  createGenerativeCharts,
  createGenerativeDiagrams,
  createGenerativeLibrary,
  defineGenerativePart,
  extendGenerativeLibrary,
  g,
  generativePlugin,
  parseGenerativeProgram,
  resolveGenerativeTree,
  type GenerativeActionEvent,
} from '../src/generative'

afterEach(() => {
  cleanup()
})

async function flushZag() {
  await act(async () => {
    await Promise.resolve()
    await Promise.resolve()
  })
}

async function clickControl(element: Element) {
  await flushZag()
  await act(async () => {
    fireEvent.click(element)
    await Promise.resolve()
    await Promise.resolve()
  })
}

describe('sigrid-ui streaming parser & schema resolver', () => {
  test('resolves top-down forward references progressively as lines stream in', () => {
    const partial1 = 'root = Column([kpi, actions])\nkpi = Metric("Revenue", "€4,800", delta="+12%", direction="u'
    const tree1 = resolveGenerativeTree(partial1, SIGRID_GENERATIVE, { streaming: true })
    expect(tree1.streaming).toBe(true)
    expect(tree1.hasPending).toBe(true)
    expect(tree1.root?.kind).toBe('element')
    if (tree1.root?.kind === 'element') {
      const children = tree1.root.props.children as readonly { kind: string; part?: string; ref?: string }[]
      expect(children).toHaveLength(2)
      expect(children[0]).toMatchObject({ kind: 'element', part: 'Metric' })
      expect(children[1]).toMatchObject({ kind: 'pending', ref: 'actions' })
    }
    // Partial enum prefix `"u` during streaming produces zero invalid-prop errors.
    expect(tree1.diagnostics.filter((d) => d.code === 'invalid-prop')).toEqual([])

    // Partial required prop holds the node pending while streaming instead of emitting missing-prop early.
    const midRequired = 'root = Column([m])\nm = Metric(label="Users"'
    const midTree = resolveGenerativeTree(midRequired, SIGRID_GENERATIVE, { streaming: true })
    expect(midTree.diagnostics.filter((d) => d.code === 'missing-prop')).toEqual([])
    if (midTree.root?.kind === 'element') {
      const children = midTree.root.props.children as readonly { kind: string }[]
      expect(children[0]?.kind).toBe('pending')
    }

    // Once streaming completes, unresolved references and missing required props report diagnostics cleanly.
    const doneIncomplete = resolveGenerativeTree(midRequired, SIGRID_GENERATIVE, { streaming: false })
    expect(doneIncomplete.diagnostics.some((d) => d.code === 'missing-prop')).toBe(true)
  })

  test('accepts bare top-level calls, outer Markdown fences, comments, and trailing string escapes', () => {
    const fenced = '```sigrid-ui\n# KPI summary\nMetric("Active seats", 128, caption="Live\\")\n```'
    const streamingProg = parseGenerativeProgram('Metric("Seats", "12\\', { streaming: true })
    expect(streamingProg.rootName).toBe('root')
    const call = streamingProg.bindings.get('root')!
    expect(call.positional[1]).toEqual({ kind: 'string', value: '12', partial: true })

    const resolved = resolveGenerativeTree(fenced, SIGRID_GENERATIVE)
    expect(resolved.root).toMatchObject({
      kind: 'element',
      part: 'Metric',
      props: { label: 'Active seats', value: 128 },
    })
  })

  test('blocks prototype keys, breaks reference cycles, and enforces depth and input caps', () => {
    const hostile = [
      '__proto__ = Text("bad")',
      'constructor = Text("bad")',
      'root = Column([a, btn])',
      'a = Column([b])',
      'b = Column([a])',
      'btn = Button("Run", "job.run", values={ __proto__: "polluted", constructor: "x", safe: "ok" })',
    ].join('\n')

    const tree = resolveGenerativeTree(hostile, SIGRID_GENERATIVE)
    expect(tree.diagnostics.some((d) => d.code === 'cycle-detected')).toBe(true)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
    if (tree.root?.kind === 'element') {
      const children = tree.root.props.children as readonly { kind: string; part?: string; props?: Record<string, unknown> }[]
      const btn = children.find((c) => c.part === 'Button')
      expect(btn?.props?.values).toEqual({ safe: 'ok' })
    }

    // Deep nesting beyond MAX_GENERATIVE_DEPTH is capped safely.
    const chain = Array.from({ length: MAX_GENERATIVE_DEPTH + 4 }, (_, i) =>
      i === 0 ? 'root = Column([n1])' : `n${i} = Column([n${i + 1}])`,
    ).join('\n')
    const deepTree = resolveGenerativeTree(chain, SIGRID_GENERATIVE)
    expect(deepTree.diagnostics.some((d) => d.code === 'depth-exceeded')).toBe(true)

    // Oversized input truncates safely with diagnostic.
    const huge = `root = Text("${'a'.repeat(MAX_GENERATIVE_CHARS + 100)}")`
    const hugeProg = parseGenerativeProgram(huge, { streaming: true })
    expect(hugeProg.diagnostics.some((d) => d.code === 'input-truncated')).toBe(true)
  })

  test('normalizes R3 primary actions, R4 nested surfaces, and ADHD >5 choice sets', () => {
    const raw = [
      'root = Card([inner, choices, actions], title="Outer")',
      'inner = Card([kpi], title="Inner")',
      'kpi = Metric("CPU", "14%")',
      'choices = ChoiceField("city", "City", [',
      '  { value: "1", label: "Milan" },',
      '  { value: "2", label: "Rome" },',
      '  { value: "3", label: "Turin" },',
      '  { value: "4", label: "Naples" },',
      '  { value: "5", label: "Bologna" },',
      '  { value: "6", label: "Florence" }',
      '])',
      'actions = Cluster([b1, b2])',
      'b1 = Button("Save", "save", primary=true)',
      'b2 = Button("Publish", "publish", primary=true)',
    ].join('\n')

    const standalone = resolveGenerativeTree(raw, SIGRID_GENERATIVE, { allowSolidPrimary: true })
    const codes = standalone.diagnostics.map((d) => d.code)
    expect(codes).toContain('r4-nested-surface')
    expect(codes).toContain('adhd-choices-compacted')
    expect(codes).toContain('r3-extra-primary')

    // Inline mode (inside Chat) demotes even the first solid button so PromptInput remains the single solid primary.
    const inlineTree = resolveGenerativeTree('root = Button("Apply", "apply", primary=true)', SIGRID_GENERATIVE, {
      allowSolidPrimary: false,
    })
    expect(inlineTree.root?.kind === 'element' && inlineTree.root.normalized.demotedPrimary).toBe(true)
  })

  test('generates system prompts and supports custom library extensions', () => {
    const customPart = defineGenerativePart({
      name: 'StatusBanner',
      description: 'Custom domain status banner.',
      role: 'content',
      positional: ['message'],
      props: {
        message: g.string(),
        level: g.optional(g.enum(['low', 'high'] as const, { default: 'low' })),
      },
      render: ({ props }) => <div>{`${props.level}:${props.message}`}</div>,
    })

    const base = createGenerativeLibrary({ parts: [customPart] })
    expect(base.parts.has('StatusBanner')).toBe(true)

    const extended = extendGenerativeLibrary(SIGRID_GENERATIVE, [customPart])
    const prompt = extended.prompt({ mode: 'fenced', instructions: 'Use EUR for currency.' })
    expect(prompt).toContain('```sigrid-ui')
    expect(prompt).toContain('StatusBanner(message: string, level?="low" | "high")')
    expect(prompt).toContain('Use EUR for currency.')
    expect(SIGRID_GENERATIVE.partList).toHaveLength(39)
    expect(prompt).toContain('leave the primary action to the composer')
    expect(prompt).not.toContain('including form submission')
    expect(SIGRID_GENERATIVE.prompt()).toContain('at most one primary action in this region, including form submission')
    expect(base.prompt()).not.toContain('Popover(')
    for (const instructions of [SIGRID_GENERATIVE.prompt(), prompt]) {
      expect(instructions).toContain('The host controls typography, icons, colours and motion')
      expect(instructions).toContain('without colour or motion')
      expect(instructions).toContain('five primary choices per group')
      expect(instructions).toContain('Popover(label: string, body: string)')
      expect(instructions).toContain('Leave completion messages, Undo and permission requests to the host')
      expect(instructions).toContain('irreversible or sensitive actions')
    }
    const example = prompt.split('\n').filter(line => line.startsWith('   ')).join('\n')
    expect(resolveGenerativeTree(example, SIGRID_GENERATIVE)).toMatchObject({
      root: { part: 'Column' }, diagnostics: [], hasPending: false,
    })
  })

  test('optional detail accepts only text and gives the model no way to open a layer or dispatch', () => {
    const example = 'root = Column([warning, details])\nwarning = Note("Offline", tone="warning")\ndetails = Popover("Last sync", "Yesterday")'
    expect(resolveGenerativeTree(example, SIGRID_GENERATIVE)).toMatchObject({
      root: { part: 'Column', props: { children: [{ part: 'Note' }, { part: 'Popover' }] } },
      diagnostics: [], hasPending: false,
    })
    for (const call of [
      'Popover("More", "Info", open=true)', 'Popover("More", "Info", intent="send")',
      'Popover("More", Button("Send", "send"))', 'Toast("Sent")', 'ConfirmDialog("Send?")',
    ]) {
      expect(resolveGenerativeTree('root = ' + call, SIGRID_GENERATIVE).diagnostics.length, call).toBeGreaterThan(0)
    }
  })

  test('reports incomplete programs, duplicate fields and nested forms through layout references', () => {
    const form = 'root = Form([field], intent="release", submit="Release")'
    const nested = form + '\nfield = Column([sub])\nsub = Form([TextField("id", "ID")], intent="send")'
    expect(resolveGenerativeTree(nested, SIGRID_GENERATIVE).diagnostics).toContainEqual(
      expect.objectContaining({ code: 'nested-form' }),
    )
    for (const code of [
      'root = Button("Delete", "delete", destructive=',
      'root = Button("Delete", "delete", destructive=)',
      form, form + '\nfield =', 'root = Form([null], intent="bad")',
      form + '\nfield = Column([TextField("id", "ID"), SwitchField("id", "Active")])',
      'root = Button("Run", "run")\nroot = Button("Delete", "delete")',
      'root = Button("Run", "run", intent="delete")',
    ]) {
      expect(resolveGenerativeTree(code, SIGRID_GENERATIVE).diagnostics.length, code).toBeGreaterThan(0)
    }
  })
})

describe('GenerativeSurface & generativePlugin React integration', () => {
  test('optional list summaries and named note details keep the condition in view', async () => {
    const code = [
      'root = Column([notice, records])',
      'notice = Note("Offline", detailsLabel="Last sync", details="Yesterday")',
      'records = ItemList([{title: "May"}], title="History", collapsible=true, defaultOpen=false, summary="1 month")',
    ].join('\n')
    render(<GenerativeSurface code={code} />)
    const details = await screen.findByRole('button', { name: 'Last sync' })
    expect(screen.getByText('Offline').closest('[hidden]')).toBeNull()
    expect(screen.getByText('Yesterday').closest('[hidden]')).not.toBeNull()
    fireEvent.click(details)
    expect(screen.getByText('Yesterday').closest('[hidden]')).toBeNull()
    const history = screen.getByRole('button', { name: /History.*1 month/ })
    expect(history.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(history)
    expect(screen.getByText('May').closest('[hidden]')).toBeNull()
    expect(screen.queryByText('1 month')).toBeNull()
  })

  test('validates required Form fields after submit gesture and dispatches typed values', () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const program = [
      'root = Form([refField, notifyField], intent="invoice.send", submit="Send invoice")',
      'refField = TextField("reference", "Invoice code", required=true)',
      'notifyField = SwitchField("notify", "Email client", defaultValue=true)',
    ].join('\n')

    render(<GenerativeSurface code={program} onAction={onAction} />)

    fireEvent.click(screen.getByRole('button', { name: 'Send invoice' }))
    expect(onAction).not.toHaveBeenCalled()
    expect(screen.getByRole('alert')).toBeTruthy()

    const input = screen.getByRole('textbox', { name: /Invoice code/ })
    fireEvent.change(input, { target: { value: 'INV-42' } })
    expect(screen.queryByRole('alert')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Send invoice' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onAction).toHaveBeenCalledWith({
      intent: 'invoice.send',
      values: { reference: 'INV-42', notify: true },
      part: 'Form',
      nodeId: 'root',
    })
  })

  test('gates destructive actions behind ConfirmDialog and waits for async Tauri/host promises', async () => {
    let resolveHost!: () => void
    const onAction = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          resolveHost = resolve
        }),
    )

    render(
      <GenerativeSurface
        code='root = Button("Delete workspace", "workspace.delete", destructive=true, confirm="Delete workspace permanently?")'
        onAction={onAction}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Delete workspace' }))
    expect(onAction).not.toHaveBeenCalled()

    const dialog = await screen.findByRole('dialog', { name: 'Delete workspace permanently?' })
    fireEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
    expect(onAction).not.toHaveBeenCalled()

    // Re-open and confirm.
    fireEvent.click(screen.getByRole('button', { name: 'Delete workspace' }))
    const reopened = await screen.findByRole('dialog', { name: 'Delete workspace permanently?' })
    fireEvent.click(within(reopened).getByRole('button', { name: 'Delete workspace' }))

    expect(onAction).toHaveBeenCalledWith({
      intent: 'workspace.delete',
      values: {},
      part: 'Button',
      nodeId: 'root',
      confirmed: true,
    })

    resolveHost()
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).toBeNull()
    })
  })

  test('streams open ```sigrid-ui fences inside Chat and localizes invalid block controls in Italian', () => {
    const onAction = vi.fn()
    const plugins = [generativePlugin({ onAction })]

    const { rerender } = render(
      <Chat
        busy={true}
        plugins={plugins}
        onSend={() => {}}
        messages={[
          { id: '1', from: 'user', text: 'Status?' },
          {
            id: '2',
            from: 'assistant',
            text: 'Checking now:\n\n```sigrid-ui\nroot = Column([m, pendingRef])\nm = Metric("Latency", "38 ms")',
          },
        ]}
      />,
    )

    const surface = screen.getByRole('group', { name: 'Generated interface' })
    expect(surface.getAttribute('data-state')).toBe('streaming')
    expect(screen.getByText('38 ms')).toBeTruthy()

    rerender(
      <Chat
        busy={false}
        plugins={plugins}
        onSend={() => {}}
        messages={[
          { id: '1', from: 'user', text: 'Status?' },
          {
            id: '2',
            from: 'assistant',
            text: 'Checking now:\n\n```sigrid-ui\nroot = Column([m, act])\nm = Metric("Latency", "38 ms")\nact = Button("Refresh", "status.refresh", primary=true)\n```',
          },
        ]}
      />,
    )

    expect(screen.getByRole('group', { name: 'Generated interface' }).getAttribute('data-state')).toBe('ready')
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({ intent: 'status.refresh', part: 'Button' }),
    )

    // Italian localization on invalid block fallback.
    render(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <GenerativeSurface code="=== invalid ===" />
      </WordsProvider>,
    )
    expect(screen.getByText(ITALIAN_WORDS.generative.invalid)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: ITALIAN_WORDS.generative.showSource }))
    expect(screen.getByText('=== invalid ===')).toBeTruthy()
  })

  test('renders Sparkbars, BarList, CategoryBar and Tracker in SIGRID_GENERATIVE and dispatches BarList row intents', () => {
    const onAction = vi.fn()
    const code = [
      'root = Column([sb, bl, cb, tr])',
      'sb = Sparkbars([4, -2, 7, 10], "Daily flow", tone="success", negativeTone="danger", highlightLast=true)',
      'bl = BarList([{id: "docs", label: "/docs", value: 320}, {id: "api", label: "/api", value: 180}], label="Top routes", intent="route.select", showShare=true)',
      'cb = CategoryBar([{label: "Fast", value: 150, hue: "emerald"}, {label: "Slow", value: 50, hue: "coral"}], label="Latency zones", markerValue=120, markerLabel="p95")',
      'tr = Tracker([{id: "d1", label: "Mon", status: "ok"}, {id: "d2", label: "Tue", status: "down", detail: "2m"}], label="API uptime", title="API", summary="99.9%")',
    ].join('\n')

    render(<GenerativeSurface code={code} onAction={onAction} />)

    expect(screen.getByRole('img', { name: 'Daily flow' }).getAttribute('data-slot')).toBe('sparkbars')
    expect(screen.getByRole('figure', { name: 'Latency zones' }).getAttribute('data-slot')).toBe('category-bar')
    expect(screen.getByRole('figure', { name: 'API uptime' }).getAttribute('data-slot')).toBe('tracker')

    const docsRow = screen.getByRole('button', { name: /\/docs/i })
    fireEvent.click(docsRow)
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        intent: 'route.select',
        values: { id: 'docs' },
        part: 'BarList',
      }),
    )
  })
})

describe('Block 1 Task 1: g.nullable, multi-choice ChoiceField & typed form inputs', () => {
  test('g.nullable preserves null entries in arrays without shifting elements and prints (string | null)[] in prompts', () => {
    const nullablePart = defineGenerativePart({
      name: 'NullableRow',
      description: 'Row holding nullable string cells.',
      role: 'content',
      positional: ['cells'],
      props: {
        cells: g.array(g.nullable(g.string())),
      },
      render: ({ props }) => <div>{props.cells.map((cell) => cell ?? '-').join('|')}</div>,
    })

    const lib = createGenerativeLibrary({ parts: [nullablePart] })
    const prompt = lib.prompt()
    expect(prompt).toContain('(string | null)[]')
    expect(prompt).toContain('NullableRow(cells: (string | null)[])')

    const resolved = resolveGenerativeTree('root = NullableRow(["€132", null, "€120"])', lib)
    expect(resolved.diagnostics).toEqual([])
    expect(resolved.root?.kind).toBe('element')
    if (resolved.root?.kind === 'element') {
      expect(resolved.root.props.cells).toEqual(['€132', null, '€120'])
    }
  })

  test('ChoiceField with multiple=true strips invalid/duplicate defaults, submits string[], validates required, and folds options 6+ behind a closed Disclosure', async () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const program = [
      'root = Form([tags], intent="tags.save", submit="Save tags")',
      'tags = ChoiceField("tags", "Tags", [',
      '  { value: "a", label: "Alpha" },',
      '  { value: "b", label: "Beta" },',
      '  { value: "c", label: "Gamma" },',
      '  { value: "d", label: "Delta" },',
      '  { value: "e", label: "Epsilon" },',
      '  { value: "f", label: "Zeta" }',
      '], multiple=true, defaultValues=["b", "unknown", "b", "f"], required=true)',
    ].join('\n')

    const resolved = resolveGenerativeTree(program, SIGRID_GENERATIVE)
    expect(resolved.diagnostics).toContainEqual(expect.objectContaining({ code: 'adhd-choices-compacted' }))
    if (resolved.root?.kind === 'element') {
      const fields = resolved.root.props.fields as readonly {
        kind: string
        props?: Record<string, unknown>
        normalized?: { compactedChoices?: boolean }
      }[]
      expect(fields[0]?.props?.defaultValues).toEqual(['b', 'f'])
      expect(fields[0]?.normalized?.compactedChoices).toBe(true)
    }

    render(<GenerativeSurface code={program} onAction={onAction} />)

    // Option 6 sits inside a closed Disclosure whose summary reports the hidden checked count.
    const more = screen.getByRole('button', { name: /More options \(1\).*1 selected/ })
    expect(more.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByText('Zeta').closest('[hidden]')).not.toBeNull()

    // Initial submit dispatches the cleaned string[] defaultValues.
    fireEvent.click(screen.getByRole('button', { name: 'Save tags' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(onAction).toHaveBeenLastCalledWith({
      intent: 'tags.save',
      values: { tags: ['b', 'f'] },
      part: 'Form',
      nodeId: 'root',
    })

    // Expand disclosure, uncheck both selected values, and verify required blocks empty [].
    await clickControl(more)
    expect(more.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Zeta').closest('[hidden]')).toBeNull()

    await clickControl(screen.getByRole('checkbox', { name: 'Beta' }))
    await clickControl(screen.getByRole('checkbox', { name: 'Zeta' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save tags' }))
    expect(onAction).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert')).toBeTruthy()

    // Selecting one option clears the error and submits string[].
    await clickControl(screen.getByRole('checkbox', { name: 'Alpha' }))
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Save tags' }))
    expect(onAction).toHaveBeenCalledTimes(2)
    expect(onAction).toHaveBeenLastCalledWith({
      intent: 'tags.save',
      values: { tags: ['a'] },
      part: 'Form',
      nodeId: 'root',
    })
  })

  test('NumberField submits 0 when required, rejects min > max when not streaming, and clamps out-of-range defaults', () => {
    const inverted = resolveGenerativeTree(
      'root = NumberField("count", "Count", min=10, max=5)',
      SIGRID_GENERATIVE,
      { streaming: false },
    )
    expect(inverted.root).toBeNull()
    expect(inverted.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid-prop' }))

    const invertedStreaming = resolveGenerativeTree(
      'root = NumberField("count", "Count", min=10, max=5)',
      SIGRID_GENERATIVE,
      { streaming: true },
    )
    expect(invertedStreaming.diagnostics.filter((d) => d.code === 'invalid-prop')).toEqual([])

    const clampedHigh = resolveGenerativeTree(
      'root = NumberField("count", "Count", min=2, max=8, defaultValue=50)',
      SIGRID_GENERATIVE,
    )
    expect(clampedHigh.root).toMatchObject({ kind: 'element', part: 'NumberField', props: { defaultValue: 8 } })

    const clampedLow = resolveGenerativeTree(
      'root = NumberField("count", "Count", min=2, max=8, defaultValue=-4)',
      SIGRID_GENERATIVE,
    )
    expect(clampedLow.root).toMatchObject({ kind: 'element', part: 'NumberField', props: { defaultValue: 2 } })

    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const program = [
      'root = Form([qty], intent="order.set", submit="Save count")',
      'qty = NumberField("count", "Count", min=0, defaultValue=0, required=true)',
    ].join('\n')

    const { container } = render(<GenerativeSurface code={program} onAction={onAction} />)
    const spin = container.querySelector<HTMLInputElement>('[data-slot="number-field-input"]')
    expect(spin?.size ?? 99).toBeLessThanOrEqual(12)
    fireEvent.click(screen.getByRole('button', { name: 'Save count' }))
    expect(screen.queryByRole('alert')).toBeNull()
    expect(onAction).toHaveBeenCalledWith({
      intent: 'order.set',
      values: { count: 0 },
      part: 'Form',
      nodeId: 'root',
    })
  })

  test('SliderField renders role="slider" with visible unit readout, wires FormField help via aria-describedby, and submits numeric payload', async () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const program = [
      'root = Form([budget], intent="budget.set", submit="Apply budget")',
      'budget = SliderField("pct", "Allocation", min=0, max=100, step=5, defaultValue=25, unit="%", help="Share of monthly budget")',
    ].join('\n')

    const { container } = render(<GenerativeSurface code={program} onAction={onAction} />)
    await flushZag()
    const slider = screen.getByRole('slider', { name: 'Allocation', hidden: true })
    expect(slider.getAttribute('aria-valuenow')).toBe('25')
    expect(slider.getAttribute('aria-valuetext')).toBe('25%')
    const helpNote = container.querySelector<HTMLElement>('[data-slot="field-help"]')
    expect(helpNote?.textContent).toBe('Share of monthly budget')
    expect(slider.getAttribute('aria-describedby')).toBe(helpNote?.id)
    expect(container.querySelector('[data-slot="field-label"]')?.getAttribute('for')).toBeNull()
    expect(container.querySelector('[data-slot="generative-slider-value"]')?.textContent).toBe('25%')

    await act(async () => {
      fireEvent.focus(slider)
      await Promise.resolve()
      await Promise.resolve()
    })
    await act(async () => {
      fireEvent.keyDown(slider, { key: 'ArrowRight' })
      await Promise.resolve()
      await Promise.resolve()
    })
    expect(slider.getAttribute('aria-valuenow')).toBe('30')
    expect(container.querySelector('[data-slot="generative-slider-value"]')?.textContent).toBe('30%')

    fireEvent.click(screen.getByRole('button', { name: 'Apply budget' }))
    expect(onAction).toHaveBeenCalledWith({
      intent: 'budget.set',
      values: { pct: 30 },
      part: 'Form',
      nodeId: 'root',
    })
  })

  test('DateField and DateRangeField resolve malformed ISO dates and invalid ranges to null and block required submission', () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const invalidDefaults = [
      'root = Form([d1, d2, r1, r2], intent="dates.save", submit="Save dates")',
      'd1 = DateField("badMonth", "Bad month", defaultValue="2026-99-99")',
      'd2 = DateField("badDay", "Bad day", defaultValue="2026-02-30")',
      'r1 = DateRangeField("inverted", "Inverted span", defaultStart="2026-06-10", defaultEnd="2026-06-05")',
      'r2 = DateRangeField("sameNight", "Stay", defaultStart="2026-06-10", defaultEnd="2026-06-10", rangeUnit="nights")',
    ].join('\n')

    const resolved = resolveGenerativeTree(invalidDefaults, SIGRID_GENERATIVE)
    expect(resolved.diagnostics).toEqual([])
    if (resolved.root?.kind === 'element') {
      const fields = resolved.root.props.fields as readonly { props?: Record<string, unknown> }[]
      expect(fields[0]?.props?.defaultValue).toBeUndefined()
      expect(fields[1]?.props?.defaultValue).toBeUndefined()
      expect(fields[2]?.props?.defaultStart).toBeUndefined()
      expect(fields[2]?.props?.defaultEnd).toBeUndefined()
      expect(fields[3]?.props?.defaultStart).toBeUndefined()
      expect(fields[3]?.props?.defaultEnd).toBeUndefined()
    }

    render(<GenerativeSurface code={invalidDefaults} onAction={onAction} />)
    fireEvent.click(screen.getByRole('button', { name: 'Save dates' }))
    expect(onAction).toHaveBeenCalledWith({
      intent: 'dates.save',
      values: {
        badMonth: null,
        badDay: null,
        inverted: null,
        sameNight: null,
      },
      part: 'Form',
      nodeId: 'root',
    })

    cleanup()
    const onRequiredAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const requiredProgram = [
      'root = Form([due, stay], intent="booking.save", submit="Book")',
      'due = DateField("due", "Due date", defaultValue="2026-02-30", required=true)',
      'stay = DateRangeField("stay", "Hotel stay", defaultStart="2026-06-10", defaultEnd="2026-06-10", rangeUnit="nights", required=true)',
    ].join('\n')

    render(<GenerativeSurface code={requiredProgram} onAction={onRequiredAction} />)
    fireEvent.click(screen.getByRole('button', { name: 'Book' }))
    expect(onRequiredAction).not.toHaveBeenCalled()
    expect(screen.getAllByRole('alert')).toHaveLength(2)
  })
})

describe('Block 1 Task 2: ComparisonList, ChangeSummary, Progress, Disclosure & Tabs', () => {
  test('ComparisonList renders 2–3 sides, preserves null at exact column index with localized unavailable text, and rejects invalid side counts', () => {
    const twoSides = resolveGenerativeTree(
      'root = ComparisonList("Two rates", ["Direct", "Member"], [{ id: "r1", label: "Rate", values: ["€132", "€120"] }])',
      SIGRID_GENERATIVE,
    )
    expect(twoSides.diagnostics).toEqual([])
    expect(twoSides.root?.kind).toBe('element')

    const tooFew = resolveGenerativeTree(
      'root = ComparisonList("Rates", ["Only"], [{ id: "r1", label: "Rate", values: ["€132"] }])',
      SIGRID_GENERATIVE,
      { streaming: false },
    )
    expect(tooFew.root).toBeNull()
    expect(tooFew.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid-prop' }))

    const tooMany = resolveGenerativeTree(
      'root = ComparisonList("Rates", ["A", "B", "C", "D"], [{ id: "r1", label: "Rate", values: ["1", "2", "3", "4"] }])',
      SIGRID_GENERATIVE,
      { streaming: false },
    )
    expect(tooMany.root).toBeNull()
    expect(tooMany.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid-prop' }))

    const threeSidesCode = [
      'root = ComparisonList("Room rates", ["Direct", "Agency", "Member"], [',
      '  { id: "rate", label: "Nightly rate", values: ["€132", null, "€120"], difference: "Member saves €12", differenceTone: "good" }',
      '])',
    ].join('\n')

    const { rerender } = render(<GenerativeSurface code={threeSidesCode} />)
    const cells = within(screen.getByRole('table', { name: 'Room rates' })).getAllByRole('cell')
    expect(cells).toHaveLength(3)
    expect(cells[0]?.lastElementChild?.textContent).toBe('€132')
    expect(cells[1]?.lastElementChild?.textContent).toBe('Not available')
    expect(cells[2]?.lastElementChild?.textContent).toBe('€120')

    rerender(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <GenerativeSurface code={threeSidesCode} />
      </WordsProvider>,
    )
    const itCells = within(screen.getByRole('table', { name: 'Room rates' })).getAllByRole('cell')
    expect(itCells[0]?.lastElementChild?.textContent).toBe('€132')
    expect(itCells[1]?.lastElementChild?.textContent).toBe(ITALIAN_WORDS.snapshot.unavailable)
    expect(itCells[2]?.lastElementChild?.textContent).toBe('€120')
  })

  test('ChangeSummary renders raised standalone, flattens inside Card with r4-nested-surface, and gates row intent dispatch', () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const standalone = [
      'root = ChangeSummary([',
      '  { id: "rev", label: "Revenue", change: "+8% to €12.4k", tone: "good", intent: "metric.open" },',
      '  { id: "err", label: "Errors", change: "+3 incidents", tone: "bad", intent: "errors.open" }',
      '], title="Weekly delta", period="Last 7d")',
    ].join('\n')

    const { container } = render(
      <GenerativeSurface code={standalone} onAction={onAction} actions={{ 'metric.open': {} }} />,
    )
    const summaryEl = container.querySelector<HTMLElement>('[data-slot="change-summary"]')
    expect(summaryEl?.getAttribute('data-variant')).toBe('raised')
    expect(summaryEl?.className).toContain('bg-raised')
    expect(summaryEl?.className).toContain('shadow-xs')

    fireEvent.click(screen.getByRole('button', { name: 'Open Revenue' }))
    expect(onAction).toHaveBeenCalledWith({
      intent: 'metric.open',
      values: { id: 'rev', label: 'Revenue' },
      part: 'ChangeSummary',
      nodeId: 'root',
    })
    expect(screen.queryByRole('button', { name: 'Open Errors' })).toBeNull()

    cleanup()
    const nested = [
      'root = Card([delta], title="Overview")',
      'delta = ChangeSummary([{ id: "rev", label: "Revenue", change: "+8%", tone: "good" }], title="Weekly delta")',
    ].join('\n')
    const nestedTree = resolveGenerativeTree(nested, SIGRID_GENERATIVE)
    expect(nestedTree.diagnostics).toContainEqual(expect.objectContaining({ code: 'r4-nested-surface' }))

    const nestedRender = render(<GenerativeSurface code={nested} />)
    const nestedSummary = nestedRender.container.querySelector<HTMLElement>('[data-slot="change-summary"]')
    expect(nestedSummary?.getAttribute('data-variant')).toBe('plain')
    expect(nestedSummary?.className).not.toContain('bg-raised')
    expect(nestedSummary?.className).not.toContain('shadow-xs')
  })

  test('Progress renders bar, ring, segments, indeterminate (omitted and null), and error states', () => {
    const code = [
      'root = Column([bar, ring, segs, indOmitted, indNull, failed])',
      'bar = Progress("Upload", 45)',
      'ring = Progress("Sync", 75, display="ring")',
      'segs = Progress("Checklist steps", 3, max=5, display="segments")',
      'indOmitted = Progress("Preparing")',
      'indNull = Progress("Indexing", null)',
      'failed = Progress("Import", 40, status="error")',
    ].join('\n')

    const { container } = render(<GenerativeSurface code={code} />)

    const bar = screen.getByRole('progressbar', { name: 'Upload' })
    expect(bar.closest('[data-slot="progress"]')).not.toBeNull()
    expect(bar.getAttribute('aria-valuenow')).toBe('45')
    expect(bar.getAttribute('aria-valuetext')).toBe('45%')
    expect(bar.getAttribute('data-state')).toBe('active')

    const ring = screen.getByRole('progressbar', { name: 'Sync' })
    expect(ring.closest('[data-slot="progress-ring"]')).not.toBeNull()
    expect(ring.getAttribute('aria-valuenow')).toBe('75')

    const segs = screen.getByRole('progressbar', { name: 'Checklist steps' })
    const segRoot = segs.closest('[data-slot="progress-segments"]')
    expect(segRoot).not.toBeNull()
    expect(segRoot?.querySelectorAll('[data-slot="progress-segment"]')).toHaveLength(5)
    expect(segRoot?.querySelectorAll('[data-slot="progress-segment"][data-filled]')).toHaveLength(3)

    for (const label of ['Preparing', 'Indexing']) {
      const ind = screen.getByRole('progressbar', { name: label })
      expect(ind.getAttribute('data-state')).toBe('indeterminate')
      expect(ind.getAttribute('aria-valuenow')).toBeNull()
      expect(ind.getAttribute('aria-valuetext')).toBe('In progress')
    }

    const err = screen.getByRole('progressbar', { name: 'Import' })
    expect(err.getAttribute('data-state')).toBe('error')
    expect(err.getAttribute('aria-valuetext')).toBe('Failed')
    expect(container.querySelector('[data-slot="progress"][data-state="error"]')?.textContent).toContain('Failed')
  })

  test('Disclosure starts closed, opens on click, and reveals invalid required Form fields automatically', () => {
    const standalone = [
      'root = Disclosure("Advanced options", [note], summary="2 settings", defaultOpen=false)',
      'note = Text("Hidden details")',
    ].join('\n')

    render(<GenerativeSurface code={standalone} />)
    const toggle = screen.getByRole('button', { name: /Advanced options/ })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByText('Hidden details').closest('[hidden]')).not.toBeNull()

    fireEvent.click(toggle)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByText('Hidden details').closest('[hidden]')).toBeNull()

    cleanup()
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const formWithDisclosure = [
      'root = Form([extra], intent="tax.save", submit="Save tax info")',
      'extra = Disclosure("Tax details", [vat], defaultOpen=false)',
      'vat = TextField("vat", "VAT number", required=true)',
    ].join('\n')

    render(<GenerativeSurface code={formWithDisclosure} onAction={onAction} />)
    const trigger = screen.getByRole('button', { name: 'Tax details' })
    expect(trigger.getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByLabelText(/VAT number/).closest('[hidden]')).not.toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Save tax info' }))
    expect(onAction).not.toHaveBeenCalled()
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByLabelText(/VAT number/).closest('[hidden]')).toBeNull()
    expect(screen.getByRole('alert').closest('[hidden]')).toBeNull()
  })

  test('Tabs switches visible panels, rejects duplicate or empty tab IDs, and flattens a Card nested inside Tabs inside an outer Card', async () => {
    const duplicateIds = resolveGenerativeTree(
      'root = Tabs("Views", [{ id: "dup", label: "One", children: [Text("1")] }, { id: "dup", label: "Two", children: [Text("2")] }])',
      SIGRID_GENERATIVE,
      { streaming: false },
    )
    expect(duplicateIds.root).toBeNull()
    expect(duplicateIds.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid-prop' }))

    const emptyId = resolveGenerativeTree(
      'root = Tabs("Views", [{ id: "   ", label: "Blank", children: [Text("1")] }])',
      SIGRID_GENERATIVE,
      { streaming: false },
    )
    expect(emptyId.root).toBeNull()
    expect(emptyId.diagnostics).toContainEqual(expect.objectContaining({ code: 'invalid-prop' }))

    const tabsCode = [
      'root = Tabs("Order views", [',
      '  { id: "summary", label: "Summary", children: [Text("Summary panel body")] },',
      '  { id: "history", label: "History", children: [Text("History panel body")] }',
      '])',
    ].join('\n')

    render(<GenerativeSurface code={tabsCode} />)
    const summaryTab = screen.getByRole('tab', { name: 'Summary' })
    const historyTab = screen.getByRole('tab', { name: 'History' })
    expect(summaryTab.getAttribute('aria-selected')).toBe('true')
    expect(historyTab.getAttribute('aria-selected')).toBe('false')
    expect(screen.getByText('Summary panel body').closest('[hidden]')).toBeNull()
    expect(screen.getByText('History panel body').closest('[hidden]')).not.toBeNull()

    await clickControl(historyTab)
    expect(summaryTab.getAttribute('aria-selected')).toBe('false')
    expect(historyTab.getAttribute('aria-selected')).toBe('true')
    await waitFor(() => {
      expect(screen.getByText('History panel body').closest('[hidden]')).toBeNull()
      expect(screen.getByText('Summary panel body').closest('[hidden]')).not.toBeNull()
    })

    cleanup()
    const nestedCardInTabs = [
      'root = Card([views], title="Outer card")',
      'views = Tabs("Sections", [{ id: "one", label: "Overview", children: [inner] }])',
      'inner = Card([Text("Nested card body")], title="Inner card")',
    ].join('\n')

    const nestedTree = resolveGenerativeTree(nestedCardInTabs, SIGRID_GENERATIVE)
    expect(nestedTree.diagnostics).toContainEqual(expect.objectContaining({ code: 'r4-nested-surface' }))

    const { container } = render(<GenerativeSurface code={nestedCardInTabs} />)
    expect(container.querySelectorAll('[data-slot="card"]')).toHaveLength(1)
    expect(screen.getByText('Inner card')).toBeTruthy()
    expect(screen.getByText('Nested card body')).toBeTruthy()
  })
})

describe('Block 1 Tasks 3 & 4: opt-in Charts & Diagrams adapters and Chat diagram plugin', () => {
  test('createGenerativeCharts registers ComboChart, Treemap, Heatmap, documents them in fenced prompts, and dispatches selection intents', () => {
    const chartLib = extendGenerativeLibrary(
      SIGRID_GENERATIVE,
      createGenerativeCharts({ ComboChart, Treemap, Heatmap }),
    )
    expect(chartLib.parts.has('ComboChart')).toBe(true)
    expect(chartLib.parts.has('Treemap')).toBe(true)
    expect(chartLib.parts.has('Heatmap')).toBe(true)

    const prompt = chartLib.prompt({ mode: 'fenced' })
    expect(prompt).toContain('ComboChart(')
    expect(prompt).toContain('Treemap(')
    expect(prompt).toContain('Heatmap(')

    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const code = [
      'root = Column([combo, tree, heat])',
      'combo = ComboChart([{ month: "Jan", rev: 120, rate: 62 }, { month: "Feb", rev: 150, rate: 71 }], [{ key: "rev", label: "Revenue", as: "bar" }, { key: "rate", label: "Rate", as: "line", axis: "end" }], label="Revenue vs rate", xKey="month")',
      'tree = Treemap([{ id: "ts", label: "TypeScript", value: 400 }, { id: "rs", label: "Rust", value: 200 }], label="Codebase share", intent="lang.select")',
      'heat = Heatmap([{ date: "2026-04-03", value: 5 }], label="April activity", from="2026-04-01", to="2026-04-07", intent="day.select")',
    ].join('\n')

    const { container } = render(<GenerativeSurface code={code} library={chartLib} onAction={onAction} />)

    expect(container.querySelector('figure[data-slot="chart"][aria-label="Revenue vs rate"]')).not.toBeNull()
    expect(screen.getByRole('figure', { name: 'Codebase share' }).getAttribute('data-slot')).toBe('treemap')
    expect(screen.getByRole('figure', { name: 'April activity' }).getAttribute('data-slot')).toBe('heatmap')

    fireEvent.click(screen.getByRole('button', { name: /TypeScript/i }))
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        intent: 'lang.select',
        values: { id: 'ts' },
        part: 'Treemap',
      }),
    )

    const dayButton = container.querySelector<HTMLButtonElement>(
      'button[data-slot="heatmap-cell"][data-date="2026-04-03"]',
    )
    expect(dayButton).not.toBeNull()
    fireEvent.click(dayButton!)
    expect(onAction).toHaveBeenCalledWith(
      expect.objectContaining({
        intent: 'day.select',
        values: { date: '2026-04-03' },
        part: 'Heatmap',
      }),
    )
  })

  test('createGenerativeDiagrams registers Diagram, renders valid c4-container, and degrades invalid cyclic dag into a warning Note without breaking siblings', () => {
    const diagramLib = extendGenerativeLibrary(SIGRID_GENERATIVE, createGenerativeDiagrams({ Diagram }))
    expect(diagramLib.parts.has('Diagram')).toBe(true)

    const validCode = [
      'root = Diagram("c4-container", "Billing containers", [',
      '  { id: "web", label: "Web App", role: "container", detail: "React SPA" },',
      '  { id: "api", label: "Billing API", role: "container", detail: "Rust API" }',
      '], [',
      '  { from: "web", to: "api", label: "HTTPS" }',
      '])',
    ].join('\n')

    const { container } = render(<GenerativeSurface code={validCode} library={diagramLib} />)
    expect(container.querySelector('[data-slot="diagram"][data-type="c4-container"]')).not.toBeNull()
    expect(screen.getByRole('img', { name: 'Billing containers' }).getAttribute('data-slot')).toBe('diagram-notation')

    cleanup()
    const cyclicCode = [
      'root = Column([broken, sibling])',
      'broken = Diagram("dag", "Broken pipeline", [',
      '  { id: "a", label: "Build" },',
      '  { id: "b", label: "Deploy" }',
      '], [',
      '  { from: "a", to: "b" },',
      '  { from: "b", to: "a" }',
      '])',
      'sibling = Text("Sibling content remains rendered")',
    ].join('\n')

    const cyclicRender = render(<GenerativeSurface code={cyclicCode} library={diagramLib} />)
    expect(cyclicRender.container.querySelector('[data-slot="generative-surface"]')?.getAttribute('data-state')).toBe('ready')
    const warningNote = cyclicRender.container.querySelector('[data-slot="note"][data-tone="warning"]')
    expect(warningNote).not.toBeNull()
    expect(warningNote?.textContent).toContain('A DAG cannot contain a cycle.')
    expect(screen.getByText('Sibling content remains rendered')).toBeTruthy()
  })

  test('createDiagramPlugin inside Chat keeps open streaming fences as source and renders zoom and source toggle controls once closed', () => {
    const onExport = vi.fn<(blob: Blob, format: 'svg' | 'png', model: DiagramModel) => void>()
    const plugins = [createDiagramPlugin({ onExport })]
    const payload = JSON.stringify({
      type: 'c4-container',
      nodes: [
        { id: 'web', label: 'Web App', role: 'container' },
        { id: 'api', label: 'API', role: 'container' },
      ],
      edges: [{ from: 'web', to: 'api', label: 'HTTPS' }],
    })

    const { container, rerender } = render(
      <Chat
        busy={true}
        plugins={plugins}
        onSend={() => {}}
        messages={[
          { id: '1', from: 'user', text: 'Draw architecture' },
          {
            id: '2',
            from: 'assistant',
            text: `Overview:\n\n\`\`\`sigrid-diagram\n${payload}`,
          },
        ]}
      />,
    )

    expect(container.querySelector('[data-slot="diagram"]')).toBeNull()
    expect(screen.queryByRole('button', { name: 'Zoom in' })).toBeNull()
    expect(container.querySelector('[data-slot="md-code"][data-lang="sigrid-diagram"]')?.textContent).toContain(
      '"c4-container"',
    )

    rerender(
      <Chat
        busy={false}
        plugins={plugins}
        onSend={() => {}}
        messages={[
          { id: '1', from: 'user', text: 'Draw architecture' },
          {
            id: '2',
            from: 'assistant',
            text: `Overview:\n\n\`\`\`sigrid-diagram\n${payload}\n\`\`\``,
          },
        ]}
      />,
    )

    expect(container.querySelector('[data-slot="diagram"][data-type="c4-container"]')).not.toBeNull()
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })
    const resetZoom = screen.getByRole('button', { name: 'Reset zoom' }) as HTMLButtonElement
    const zoomOut = screen.getByRole('button', { name: 'Zoom out' })
    expect(resetZoom.textContent).toBe('100%')
    expect(resetZoom.disabled).toBe(true)
    expect(resetZoom.className).toContain('tabular-nums')

    fireEvent.click(zoomIn)
    expect(resetZoom.textContent).toBe('125%')
    expect(resetZoom.disabled).toBe(false)
    fireEvent.click(resetZoom)
    expect(resetZoom.textContent).toBe('100%')
    expect(resetZoom.disabled).toBe(true)
    fireEvent.click(zoomOut)
    expect(resetZoom.textContent).toBe('75%')

    const showSource = screen.getByRole('button', { name: 'Show source' })
    expect(showSource.getAttribute('aria-expanded')).toBe('false')
    expect(showSource.getAttribute('aria-controls')).toBeNull()
    expect(container.querySelector('[data-slot="md-code"][data-lang="sigrid-diagram"]')).toBeNull()

    fireEvent.click(showSource)
    const hideSource = screen.getByRole('button', { name: 'Hide source' })
    expect(hideSource.getAttribute('aria-expanded')).toBe('true')
    const sourceRegion = container.querySelector<HTMLElement>('[data-slot="diagram-source"]')
    expect(sourceRegion?.id).toBeTruthy()
    expect(hideSource.getAttribute('aria-controls')).toBe(sourceRegion?.id)
    expect(container.querySelector('[data-slot="md-code"][data-lang="sigrid-diagram"]')?.textContent).toContain(
      '"c4-container"',
    )

    fireEvent.click(hideSource)
    expect(screen.getByRole('button', { name: 'Show source' }).getAttribute('aria-expanded')).toBe('false')
    expect(container.querySelector('[data-slot="md-code"][data-lang="sigrid-diagram"]')).toBeNull()

    // Interactive Diagram delegation merges export/source actions into one single toolbar row.
    cleanup()
    const interactiveRender = render(
      <Chat
        busy={false}
        plugins={[createDiagramPlugin({ diagram: Diagram, interactive: true, onExport })]}
        onSend={() => {}}
        messages={[
          { id: '1', from: 'assistant', text: `\`\`\`sigrid-diagram\n${payload}\n\`\`\`` },
        ]}
      />,
    )
    expect(interactiveRender.container.querySelectorAll('[data-slot="diagram-toolbar"]')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Explore graph' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Show source' })).toBeTruthy()
  })
})

describe('Block 2 Task 5: MatchReview, Checklist, ArtifactCard & host-only ActionReceipt', () => {
  test('MatchReview flattens inside Card with r4-nested-surface and dispatches intent with { matches } on confirm', async () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const program = [
      'root = Card([review], title="Import review")',
      'review = MatchReview([',
      '  { id: "tx-1", label: "Acme Coffee", meta: "€4.50", suggested: "meals", confidence: 0.92 },',
      '  { id: "tx-2", label: "City Metro", meta: "€2.20", suggested: "travel", confidence: 0.88 }',
      '], [',
      '  { value: "meals", label: "Meals" },',
      '  { value: "travel", label: "Travel" }',
      '], "matches.apply", title="Categorize expenses", confirmLabel="Apply matches")',
    ].join('\n')

    const resolved = resolveGenerativeTree(program, SIGRID_GENERATIVE)
    expect(resolved.diagnostics).toContainEqual(expect.objectContaining({ code: 'r4-nested-surface' }))

    const { container } = render(<GenerativeSurface code={program} onAction={onAction} />)
    const reviewEl = container.querySelector<HTMLElement>('[data-slot="match-review"]')
    expect(reviewEl?.getAttribute('data-variant')).toBe('plain')
    expect(reviewEl?.className).not.toContain('bg-raised')
    expect(reviewEl?.className).not.toContain('shadow-xs')

    await clickControl(screen.getByRole('checkbox', { name: 'Confirm Acme Coffee' }))
    fireEvent.click(screen.getByRole('button', { name: 'Apply matches' }))
    expect(onAction).toHaveBeenCalledWith({
      intent: 'matches.apply',
      values: {
        matches: {
          'tx-1': { target: 'meals', confirmed: true },
          'tx-2': { target: 'travel', confirmed: false },
        },
      },
      part: 'MatchReview',
      nodeId: 'review',
    })
  })

  test('Checklist submits checked IDs inside Form, enforces required when all unchecked, and works standalone with intent', async () => {
    const onFormAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const formProgram = [
      'root = Form([plan], intent="deploy.run", submit="Run plan")',
      'plan = Checklist("steps", [',
      '  { id: "build", label: "Build bundle", checked: true },',
      '  { id: "smoke", label: "Run smoke checks", checked: false }',
      '], title="Release steps", required=true)',
    ].join('\n')

    const { container } = render(<GenerativeSurface code={formProgram} onAction={onFormAction} />)
    const checklistEl = container.querySelector('[data-slot="action-checklist"]')
    expect(checklistEl?.getAttribute('data-variant')).toBe('plain')
    expect(checklistEl?.getAttribute('data-required')).toBe('')
    expect(checklistEl?.querySelector('[data-slot="action-checklist-title"]')?.textContent).toContain('*')

    fireEvent.click(screen.getByRole('button', { name: 'Run plan' }))
    expect(onFormAction).toHaveBeenCalledTimes(1)
    expect(onFormAction).toHaveBeenLastCalledWith({
      intent: 'deploy.run',
      values: { steps: ['build'] },
      part: 'Form',
      nodeId: 'root',
    })

    await clickControl(screen.getByRole('checkbox', { name: 'Build bundle' }))
    fireEvent.click(screen.getByRole('button', { name: 'Run plan' }))
    expect(onFormAction).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('alert')).toBeTruthy()

    await clickControl(screen.getByRole('checkbox', { name: 'Run smoke checks' }))
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Run plan' }))
    expect(onFormAction).toHaveBeenCalledTimes(2)
    expect(onFormAction).toHaveBeenLastCalledWith({
      intent: 'deploy.run',
      values: { steps: ['smoke'] },
      part: 'Form',
      nodeId: 'root',
    })

    cleanup()
    const onStandaloneAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const standaloneProgram = [
      'root = Checklist("tasks", [',
      '  { id: "t1", label: "Notify team", checked: true },',
      '  { id: "t2", label: "Archive draft", checked: true }',
      '], title="Follow-up", intent="tasks.confirm", confirmLabel="Confirm tasks")',
    ].join('\n')

    const standalone = render(<GenerativeSurface code={standaloneProgram} onAction={onStandaloneAction} />)
    expect(standalone.container.querySelector('[data-slot="action-checklist"]')?.getAttribute('data-variant')).toBe(
      'raised',
    )
    await clickControl(screen.getByRole('checkbox', { name: 'Archive draft' }))
    fireEvent.click(screen.getByRole('button', { name: 'Confirm tasks' }))
    expect(onStandaloneAction).toHaveBeenCalledWith({
      intent: 'tasks.confirm',
      values: { tasks: ['t1'], added: [] },
      part: 'Checklist',
      nodeId: 'root',
    })
  })

  test('ArtifactCard flattens inside Card and dispatches openIntent and downloadIntent only when permitted in actions', () => {
    const onAction = vi.fn<(event: GenerativeActionEvent) => void>()
    const program = [
      'root = Card([art], title="Outputs")',
      'art = ArtifactCard("Q4 Report.pdf", kind="document", version="v2", meta="420 KB", status="ready", openIntent="artifact.open", downloadIntent="artifact.download", values={ id: "rep-4" })',
    ].join('\n')

    const resolved = resolveGenerativeTree(program, SIGRID_GENERATIVE)
    expect(resolved.diagnostics).toContainEqual(expect.objectContaining({ code: 'r4-nested-surface' }))

    const { container, rerender } = render(
      <GenerativeSurface code={program} onAction={onAction} actions={{ 'artifact.open': {} }} />,
    )
    const cardEl = container.querySelector<HTMLElement>('[data-slot="artifact-card"]')
    expect(cardEl?.getAttribute('data-variant')).toBe('plain')
    expect(cardEl?.className).not.toContain('bg-raised')
    expect(cardEl?.className).not.toContain('shadow-xs')

    expect(screen.queryByRole('button', { name: 'Download' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    expect(onAction).toHaveBeenCalledWith({
      intent: 'artifact.open',
      values: { id: 'rep-4' },
      part: 'ArtifactCard',
      nodeId: 'art',
    })

    rerender(
      <GenerativeSurface
        code={program}
        onAction={onAction}
        actions={{ 'artifact.open': {}, 'artifact.download': {} }}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Download' }))
    expect(onAction).toHaveBeenCalledWith({
      intent: 'artifact.download',
      values: { id: 'rep-4' },
      part: 'ArtifactCard',
      nodeId: 'art',
    })
  })

  test('ActionReceipt stays host-only and emits unknown-part diagnostic in SIGRID_GENERATIVE', () => {
    expect(SIGRID_GENERATIVE.parts.has('ActionReceipt')).toBe(false)
    const resolved = resolveGenerativeTree('root = ActionReceipt("Sent")', SIGRID_GENERATIVE)
    expect(resolved.root).toBeNull()
    expect(resolved.diagnostics).toContainEqual(
      expect.objectContaining({ code: 'unknown-part', target: 'ActionReceipt' }),
    )
  })
})
