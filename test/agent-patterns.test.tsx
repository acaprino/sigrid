// @vitest-environment node
// Pure model invariants for agent workflow parts (`tool-call-model`, `agent-trail-model`, `agent-handoff-model`,
// `trace-waterfall-model`). Interactive DecisionInbox, AgentTrail, AgentHandoff, TraceWaterfall, ToolCallCard,
// ToolCallGroup and ChangeSummary E2E coverage lives in `test/browser/components/agent-workflows.spec.ts`,
// `test/browser/components/triage-forms.spec.ts` and `test/browser/components/feedback-status.spec.ts`.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, test } from 'vitest'
import type { TraceSpan } from '../src/assemblies'
import { ChainOfThought, Conversation, Inquiry, PermissionRequest, Suggestions, formatInquiryAnswer } from '../src/components'
import { formatToolDuration, formatToolPayload, nextToolTick, tokenizeJson } from '../src/internal/tool-call-model'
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

describe('Agent workflow pure models', () => {
  test('the stopwatch wakes exactly when the displayed duration changes', () => {
    for (const ms of [0, 187, 59_999, 60_000, 120_345, 3_599_999, 3_600_000, 86_399_999, 86_400_000]) {
      const next = ms + nextToolTick(ms)
      expect(formatToolDuration(next - 1, true)).toBe(formatToolDuration(ms, true))
      expect(formatToolDuration(next, true)).not.toBe(formatToolDuration(ms, true))
    }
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

  test('formatInquiryAnswer, ChainOfThought pending-step fallback, and Inquiry controlled choice/Select ARIA hold', () => {
    expect(formatInquiryAnswer({ kind: 'text', text: 'Executive team' })).toBe('Executive team')
    expect(
      formatInquiryAnswer({
        kind: 'choice',
        values: ['canary', 'Custom guard'],
        labels: ['Canary 5 %', 'Custom guard'],
        customText: 'Custom guard',
      }),
    ).toBe('Canary 5 %, Custom guard')

    // ChainOfThought with `busy` and no explicit `running` step highlights the first non-done step (`Step B`), not the last (`Step C`).
    const cotHtml = renderToStaticMarkup(
      React.createElement(ChainOfThought, {
        busy: true,
        steps: [
          { id: '1', label: 'Step A', status: 'done' },
          { id: '2', label: 'Step B', status: 'todo' },
          { id: '3', label: 'Step C', status: 'todo' },
        ],
      }),
    )
    expect(cotHtml).toContain('Thinking')
    expect(cotHtml).toContain('Step B')
    expect(cotHtml).not.toContain('>Step C</span>')
    expect(cotHtml).toContain('size-4')

    // Controlled multi-choice Inquiry renders controlled `selected` + `customValue`, and >5 single-choice wires `aria-describedby` on Select.
    const controlledMultiHtml = renderToStaticMarkup(
      React.createElement(Inquiry, {
        question: 'Pick safeguards',
        context: 'Choose before rollout.',
        options: [
          { value: 'a', label: 'Canary', description: 'Internal first' },
          { value: 'b', label: 'Kill switch', description: 'Fast revert' },
        ],
        multiple: true,
        allowCustom: true,
        selected: ['b', '__sigrid_custom__'],
        customValue: 'DBA check',
        onSubmit: () => {},
      }),
    )
    expect(controlledMultiHtml).toContain('DBA check')

    const sixOptions = Array.from({ length: 6 }, (_, i) => ({ value: `r${i}`, label: `Region ${i}` }))
    const selectHtml = renderToStaticMarkup(
      React.createElement(Inquiry, {
        question: 'Primary region',
        context: 'Data residency requirement.',
        options: sixOptions,
        selected: ['r2'],
        onSubmit: () => {},
      }),
    )
    expect(selectHtml).toContain('Region 2')
    expect(selectHtml).toMatch(/aria-describedby="[^"]+-context"/)
  })

  test('SSR keeps Inquiry, Conversation, PermissionRequest and Suggestions still while DEMO_MOVEMENTS exposes chat and conversation movements', () => {
    const inquirySsrHtml = renderToStaticMarkup(
      React.createElement(Inquiry, { question: 'Tone?', animated: true, onSubmit: () => {} }),
    )
    expect(inquirySsrHtml).not.toContain('data-animated')

    const convSsrHtml = renderToStaticMarkup(
      React.createElement(Conversation, { animated: true }, 'Turn'),
    )
    expect(convSsrHtml).not.toContain('data-animated')

    const permSsrHtml = renderToStaticMarkup(
      React.createElement(PermissionRequest, { title: 'Send email?', animated: true, onAllow: () => {}, onDeny: () => {} }),
    )
    expect(permSsrHtml).not.toContain('data-animated')

    const suggestionsSsrHtml = renderToStaticMarkup(
      React.createElement(Suggestions, { items: [{ id: '1', label: 'Draft reply' }], animated: true, onSelect: () => {} }),
    )
    expect(suggestionsSsrHtml).not.toContain('data-animated')

    const gallery = readFileSync(join(__dirname, '..', 'showcase', 'motion-gallery.tsx'), 'utf8')
    expect(gallery).toMatch(/conversation:\s*\['row-enter'/)
    expect(gallery).toMatch(/chat:\s*\['row-enter'/)
  })
})
