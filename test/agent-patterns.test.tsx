// Agent workflow patterns (`ChangeSummary`, `DecisionInbox`, `ToolCallCard`, `ToolCallGroup`, `AgentTrail`,
// `AgentHandoff`, `TraceWaterfall`): pure model invariants and interactive UI contracts (expand/collapse, error
// recovery, inline confirmation & auto-fold, approval gate Esc focus return, forward-only relay assignment, lost-item
// restoration, WAI-ARIA tree navigation, details dialog and Italian localization).
import * as React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, MotionProvider, WordsProvider } from '../src'
import { AgentTrail, ChangeSummary, DecisionInbox, ToolCallCard, ToolCallGroup } from '../src/components'
import { AgentHandoff, TraceWaterfall, type TraceSpan } from '../src/assemblies'
import { formatToolDuration, formatToolPayload, tokenizeJson } from '../src/internal/tool-call-model'
import { formatTrailDuration, windowSubsteps } from '../src/internal/agent-trail-model'
import { canAssignForward, handoffsForColumn, previewHandoffItems, resolveAgentTask } from '../src/internal/agent-handoff-model'
import {
  collectDescendants,
  computeAxisScale,
  computeTraceRollups,
  findSlowestSpanId,
  flattenTrace,
  formatTraceCost,
  formatTraceDuration,
  spanBarGeometry,
} from '../src/internal/trace-waterfall-model'

describe('Agent workflow patterns', () => {
  test('a decision keeps focus, waits for confirmation, and can be retried after rejection', async () => {
    let reject!: () => void
    const failed = new Promise<void>((_, no) => { reject = () => no(new Error('offline')) })
    const onDecide = vi.fn().mockReturnValueOnce(failed).mockResolvedValueOnce(undefined)
    render(
      <DecisionInbox foldDelayMs={0} onDecide={onDecide} decisions={[
        { id: 'one', title: 'First decision', primary: 'Apply', secondary: 'Skip', collapsed: true },
        { id: 'two', title: 'Second decision', primary: 'Continue', secondary: 'Stop', collapsed: true },
      ]} />,
    )
    const folded = screen.getByRole('button', { name: 'Open decision: First decision' })
    folded.focus()
    fireEvent.click(folded)
    const apply = screen.getByRole('button', { name: 'Apply' })
    expect(document.activeElement).toBe(apply)
    fireEvent.click(apply)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onDecide).toHaveBeenCalledTimes(1)
    expect(screen.getByText('2 need your input')).toBeTruthy()
    await act(async () => reject())
    expect(screen.getByRole('alert').textContent).toMatch(/Try again/)
    apply.focus()
    await act(async () => fireEvent.click(apply))
    expect(screen.getByText('1 needs your input')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Continue' }))
  })

  test('decline-only approval follows focus and leaves unrelated Escape presses alone', () => {
    const decline = vi.fn()
    render(
      <>
        <button type="button">Other action</button>
        <AgentTrail title="Review" onDecline={decline} steps={[
          { id: 'gate', title: 'Write', state: 'waiting' },
        ]} />
      </>,
    )
    const trigger = screen.getByRole('button', { name: 'Needs you' })
    fireEvent.click(trigger)
    const action = screen.getByRole('button', { name: 'Decline' })
    expect(document.activeElement).toBe(action)
    const other = screen.getByRole('button', { name: 'Other action' })
    other.focus()
    fireEvent.keyDown(other, { key: 'Escape' })
    expect(document.activeElement).toBe(other)
    action.focus()
    fireEvent.keyDown(action, { key: 'Escape' })
    expect(document.activeElement).toBe(trigger)
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('button', { name: 'Decline' }))
    expect(decline).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Review' }))
  })

  test('pure models handle durations, JSON tokens, substep windowing, forward relay rules and waterfall rollups', () => {
    // tool-call-model
    expect(formatToolDuration(420, false)).toBe('420ms')
    expect(formatToolDuration(420, true)).toBe('0.4s')
    expect(formatToolDuration(65_000, false)).toBe('1m 05s')
    const parsed = formatToolPayload('{"ok":true,"count":3}')
    expect(parsed.json).toBe(true)
    const tokenKinds = tokenizeJson(parsed.text).filter((t) => t.kind !== 'plain').map((t) => t.kind)
    expect(tokenKinds).toEqual(['key', 'lit', 'key', 'num'])
    expect(formatToolPayload('plain output')).toEqual({ text: 'plain output', json: false })

    // agent-trail-model
    expect(formatTrailDuration(400)).toBe('<1s')
    expect(formatTrailDuration(8000)).toBe('8s')
    expect(formatTrailDuration(64_000)).toBe('1m 4s')
    expect(formatTrailDuration('custom')).toBe('custom')
    const seven = Array.from({ length: 7 }, (_, idx) => ({
      id: `s${idx}`,
      title: `Substep ${idx}`,
      state: idx === 3 ? ('running' as const) : idx < 3 ? ('done' as const) : ('pending' as const),
    }))
    const win = windowSubsteps(seven, false)
    expect(win.foldable).toBe(true)
    expect(win.earlierCount).toBe(1)
    expect(win.moreCount).toBe(1)
    expect(win.visible).toHaveLength(5)
    expect(windowSubsteps(seven, true).visible).toHaveLength(7)

    // agent-handoff-model
    expect(canAssignForward(0, 1)).toBe(true)
    expect(canAssignForward(1, 1)).toBe(false)
    expect(canAssignForward(2, 0)).toBe(false)
    const ordered = handoffsForColumn(
      [
        { id: 'old', from: 'a', to: 'b', task: 'First' },
        { id: 'other', from: 'b', to: 'c', task: 'Other' },
        { id: 'new', from: 'a', to: 'b', task: 'Second' },
      ],
      'a',
      'b',
    )
    expect(ordered.map((h) => h.id)).toEqual(['new', 'old'])
    const tasks = [
      { id: 't1', title: 'Queued', status: 'todo' as const },
      { id: 't2', title: 'Active', status: 'working' as const, agent: 'b' },
    ]
    expect(resolveAgentTask(tasks, 'a', true)).toMatchObject({ task: { id: 't1' }, upNext: true })
    expect(resolveAgentTask(tasks, 'b', false)).toMatchObject({ task: { id: 't2' }, upNext: false })
    expect(
      previewHandoffItems(
        [{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4', lost: true }],
        3,
      ).map((item) => item.id),
    ).toEqual(['1', '2', '4'])

    // trace-waterfall-model
    const root: TraceSpan = {
      id: 'root',
      name: 'Orchestrator',
      kind: 'agent',
      status: 'done',
      start: 0,
      end: 8400,
      children: [
        { id: 'llm1', name: 'Plan', kind: 'llm', status: 'done', start: 200, end: 2200, tokensIn: 1000, tokensOut: 200, cost: 0.03 },
        {
          id: 'sub1',
          name: 'Verifier',
          kind: 'subagent',
          status: 'done',
          start: 2300,
          end: 8200,
          children: [
            { id: 'tool1', name: 'run_tests', kind: 'tool', status: 'done', start: 2400, end: 7900 },
            { id: 'llm2', name: 'Summarize', kind: 'llm', status: 'done', start: 7950, end: 8150, tokensIn: 400, tokensOut: 100, cost: 0.012 },
          ],
        },
      ],
    }
    const rollups = computeTraceRollups(root)
    expect(rollups.get('root')?.cost).toBeCloseTo(0.042, 6)
    expect(rollups.get('root')?.tokensIn).toBe(1400)
    expect(rollups.get('root')?.tokensOut).toBe(300)
    expect(findSlowestSpanId(root)).toBe('tool1')
    expect(flattenTrace(root, new Set(['sub1']), rollups).map((r) => r.span.id)).toEqual(['root', 'llm1', 'sub1'])
    expect(collectDescendants(root.children![1]!).map((c) => c.id)).toEqual(['tool1', 'llm2'])
    expect(computeAxisScale(8400, 10_000).range).toBe(10_000)
    expect(spanBarGeometry(2000, 7000, 10_000)).toEqual({ startPct: 20, widthPct: 50 })
    expect(formatTraceDuration(2500)).toBe('2.5s')
    expect(formatTraceDuration(2500, 'it')).toBe('2,5s')
    expect(formatTraceCost(0.042)).toBe('$0.042')
  })

  test('components and assemblies execute full interactions, keyboard focus and Italian localization', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    // 1. ChangeSummary
    const { rerender } = render(
      <ChangeSummary
        period="After scan"
        changes={[
          { label: 'Copies found', change: '14 (+3)', tone: 'good' },
          { label: 'PATH conflicts', change: '2 shadowed', detail: '/usr/local/bin', tone: 'warning' },
        ]}
      />,
    )
    expect(screen.getByRole('region', { name: "What's changed" })).toBeTruthy()
    expect(screen.getByText('14 (+3)')).toBeTruthy()
    expect(screen.getByText('/usr/local/bin')).toBeTruthy()

    // 2. DecisionInbox: decide first -> folds immediately (foldDelayMs=0), opens collapsed second -> decide -> all caught up
    const onDecide = vi.fn()
    rerender(
      <DecisionInbox
        foldDelayMs={0}
        onDecide={onDecide}
        decisions={[
          { id: 'd1', title: 'Replace legacy hook', tags: ['muro', 'codex'], primary: 'Replace', secondary: 'Keep' },
          { id: 'd2', title: 'Remove shadowed copy', primary: 'Remove', secondary: 'Skip', collapsed: true },
        ]}
      />,
    )
    expect(screen.getByText('2 need your input')).toBeTruthy()
    expect(screen.getByText('muro')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Replace' }))
    expect(onDecide).toHaveBeenCalledWith(expect.objectContaining({ id: 'd1' }), 'primary')
    expect(screen.getByText('1 needs your input')).toBeTruthy()
    // Second collapsed decision unfolded automatically
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.getByText('All caught up')).toBeTruthy()

    // 3. ToolCallGroup + ToolCallCard: group summary, error auto-open, retry & JSON copy
    const onRetry = vi.fn()
    rerender(
      <ToolCallGroup>
        <>
          <ToolCallCard name="read_file" status="success" duration={180} args={{ path: 'a.ts' }} result={{ lines: 10 }} />
          <ToolCallCard name="run_cmd" status="error" error="Exit 1" onRetry={onRetry} args={{ cmd: 'test' }} />
        </>
      </ToolCallGroup>,
    )
    const groupTrigger = screen.getByRole('button', { name: /Used 2 tools/ })
    expect(groupTrigger.textContent).toContain('1 failed')
    fireEvent.click(groupTrigger)
    // Error card auto-opened
    expect(screen.getByText('Exit 1')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy arguments' }))
    })
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining('"cmd": "test"'))

    // 4. AgentTrail: folding >6 substeps + approval gate Esc focus restoration + Approve
    const onApprove = vi.fn()
    const onDecline = vi.fn()
    const substeps = Array.from({ length: 7 }, (_, idx) => ({
      id: `sub-${idx}`,
      title: `Action ${idx + 1}`,
      state: idx === 3 ? ('running' as const) : idx < 3 ? ('done' as const) : ('pending' as const),
    }))
    rerender(
      <AgentTrail
        title="Harmonize"
        onApprove={onApprove}
        onDecline={onDecline}
        steps={[
          { id: 'st1', title: 'Validate', state: 'done', duration: 3000 },
          { id: 'st2', title: 'Apply', state: 'running', status: 'Writing', substeps },
          { id: 'st3', title: 'Save', state: 'waiting', gate: true, ask: 'Write 2 files?' },
        ]}
      />,
    )
    expect(screen.getByLabelText('1 of 3 steps done')).toBeTruthy()
    expect(screen.getByRole('button', { name: '+1 earlier' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: '+1 more' }))
    expect(screen.getByText('Action 7')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Show fewer' })).toBeTruthy()

    const needsYou = screen.getByRole('button', { name: 'Needs you' })
    fireEvent.click(needsYou)
    const approveBtn = screen.getByRole('button', { name: 'Approve' })
    expect(document.activeElement).toBe(approveBtn)
    fireEvent.keyDown(approveBtn, { key: 'Escape' })
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull()
    fireEvent.click(needsYou)
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
    expect(onApprove).toHaveBeenCalledWith(expect.objectContaining({ id: 'st3' }))

    // 5. AgentHandoff: lost item explanation + Add back + copy resume command + forward-only assign
    const onAssign = vi.fn()
    const onRestore = vi.fn()
    rerender(
      <AgentHandoff
        onAssign={onAssign}
        onRestore={onRestore}
        agents={[
          { id: 'claude', name: 'Claude Code', model: 'Opus' },
          { id: 'codex', name: 'Codex', model: 'GPT-5' },
          { id: 'verifier', name: 'Verifier' },
        ]}
        handoffs={[
          {
            id: 'h1',
            from: 'claude',
            to: 'codex',
            task: 'Session #42',
            command: 'codex resume sess_42',
            items: [
              { id: 'i1', label: 'schema-researcher', kind: 'subagent' },
              { id: 'i2', label: 'raw logs', kind: 'note', lost: true, why: 'Context limit' },
            ],
          },
        ]}
        tasks={[{ id: 't1', title: 'Session #42', status: 'working', agent: 'codex' }]}
      />,
    )
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy command' }))
    })
    expect(writeText).toHaveBeenCalledWith('codex resume sess_42')
    fireEvent.click(screen.getByRole('button', { name: /raw logs/ }))
    expect(screen.getByText('Context limit')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Add back raw logs' }))
    expect(onRestore).toHaveBeenCalledWith(expect.objectContaining({ id: 'h1' }), expect.objectContaining({ id: 'i2' }))
    // Pick up handoff and pass forward to Verifier (never backwards to Claude Code)
    fireEvent.click(screen.getByRole('button', { name: 'Pass Session #42 to a later agent' }))
    expect(screen.queryByRole('button', { name: 'Pass to Claude Code' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Pass to Codex' })).toBeNull()
    const verifier = screen.getByRole('button', { name: 'Pass to Verifier' })
    verifier.focus()
    fireEvent.click(verifier)
    expect(onAssign).toHaveBeenCalledWith(expect.objectContaining({ id: 't1' }), expect.objectContaining({ id: 'verifier' }))
    expect(document.activeElement).toBe(screen.getByRole('article', { name: 'Verifier' }))

    // 6. TraceWaterfall: keyboard tree nav + collapse/expand + open details dialog + Italian words
    const traceRoot: TraceSpan = {
      id: 'run',
      name: 'Orchestrator',
      kind: 'agent',
      status: 'done',
      start: 0,
      end: 5000,
      children: [
        { id: 'llm', name: 'Plan', kind: 'llm', status: 'done', start: 100, end: 3600, tokensIn: 900, tokensOut: 150, cost: 0.025, input: 'Prompt A', output: 'Plan B' },
        { id: 'tool', name: 'verify', kind: 'tool', status: 'done', start: 3700, end: 4900 },
      ],
    }
    rerender(<TraceWaterfall root={traceRoot} />)
    const tree = screen.getByRole('tree', { name: 'Trace' })
    const rows = within(tree).getAllByRole('treeitem')
    expect(rows).toHaveLength(3)
    expect(screen.getByText('Slowest')).toBeTruthy()
    // ArrowLeft collapses root -> 1 row; ArrowRight re-expands -> 3 rows; ArrowDown + Enter opens LLM details dialog
    fireEvent.keyDown(rows[0]!, { key: 'ArrowLeft' })
    expect(within(tree).getAllByRole('treeitem')).toHaveLength(1)
    fireEvent.keyDown(within(tree).getAllByRole('treeitem')[0]!, { key: 'ArrowRight' })
    const expandedRows = within(tree).getAllByRole('treeitem')
    expect(expandedRows).toHaveLength(3)
    fireEvent.keyDown(expandedRows[1]!, { key: 'Enter' })
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText('Prompt A')).toBeTruthy()
    expect(within(dialog).getByText('Plan B')).toBeTruthy()

    // Italian WordsProvider localization across new components
    rerender(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <MotionProvider animated={false}>
          <ChangeSummary changes={[{ label: 'Copie', change: '4', tone: 'neutral' }]} />
          <DecisionInbox decisions={[{ id: 'it-1', title: 'Sostituisci', primary: 'Sì', secondary: 'No' }]} />
          <TraceWaterfall root={traceRoot} />
        </MotionProvider>
      </WordsProvider>,
    )
    expect(screen.getByRole('region', { name: 'Cosa è cambiato' })).toBeTruthy()
    expect(screen.getByText('1 richiede la tua scelta')).toBeTruthy()
    expect(screen.getByRole('region', { name: 'Traccia' })).toBeTruthy()
    expect(screen.getByText('Più lenta')).toBeTruthy()
  })
})
