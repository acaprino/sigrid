// Unit and accessible component contract tests for `@acaprino/sigrid/generative` (`src/internal/generative-lang.ts`
// and `src/assemblies/generative-ui.tsx`): streaming parser tolerance, forward references, schema validation, security
// bounds (prototype keys, cycles, depth/node/size caps), R3/R4/ADHD structural normalization, system prompt generation,
// form validation after gesture, `ConfirmDialog` gating, `Chat` fenced streaming via `generativePlugin`, and Italian words.
import * as React from 'react'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, WordsProvider } from '../src'
import { Chat } from '../src/assemblies'
import {
  GenerativeSurface,
  MAX_GENERATIVE_CHARS,
  MAX_GENERATIVE_DEPTH,
  SIGRID_GENERATIVE,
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
    expect(SIGRID_GENERATIVE.partList).toHaveLength(27)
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
