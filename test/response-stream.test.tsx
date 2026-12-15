// @vitest-environment node
// Pure ResponseStream model invariants (deterministic 3x3 marks, half-word buffering, bends, nested fenced code blocks,
// sliding word window, bend-aware sentence extraction and meta formatting). Interactive UI/keyboard/Italian/responsive
// coverage lives in `test/browser/components/chat.spec.ts`.
import { describe, expect, test } from 'vitest'
import {
  RESPONSE_WORD_WINDOW,
  agentMarkCells,
  computeWordWindowStart,
  extractCompletedSentences,
  formatStreamMeta,
  isInsideOpenFence,
  parseStreamItems,
  visibleStreamText,
} from '../src/internal/response-stream-model'

describe('ResponseStream pure stream model', () => {
  test('handles deterministic marks, half-word buffering, nested fences, bends, sliding window and completed sentences', () => {
    const atlas = agentMarkCells('atlas')
    expect(atlas).toHaveLength(9)
    expect(atlas).toEqual(agentMarkCells('atlas'))
    expect(atlas.filter(Boolean).length).toBeGreaterThanOrEqual(5)
    expect(atlas.filter(Boolean).length).toBeLessThanOrEqual(7)
    for (let r = 0; r < 3; r += 1) expect(atlas[r * 3]).toBe(atlas[r * 3 + 2])
    expect(agentMarkCells('atlas')).not.toEqual(agentMarkCells('scribe-2'))

    expect(visibleStreamText('Hello wor', 'streaming')).toBe('Hello ')
    expect(visibleStreamText('Hello world ', 'streaming')).toBe('Hello world ')
    expect(visibleStreamText('Hello wor', 'stopped')).toBe('Hello wor')
    expect(visibleStreamText('Hello wor', 'failed')).toBe('Hello wor')
    expect(visibleStreamText('Hello wor', 'done')).toBe('Hello wor')
    expect(visibleStreamText('```ts\nconst answer=42', 'streaming')).toBe('```ts\nconst answer=42')
    expect(isInsideOpenFence('```not`fence\nplain')).toBe(false)

    const nestedFence = '````md\n```ts\nconst x = 1\n```\n````'
    expect(isInsideOpenFence('````md\n```ts\nconst x = 1\n```')).toBe(true)
    expect(isInsideOpenFence(nestedFence)).toBe(false)
    const nestedItems = parseStreamItems(nestedFence)
    expect(nestedItems).toHaveLength(1)
    expect(nestedItems[0]?.kind === 'block' && nestedItems[0].block.kind === 'code' ? nestedItems[0].block.text : '').toBe(
      '```ts\nconst x = 1\n```',
    )

    const sample = 'First part.\n```ts\nconst x = 1\n```\nAfter bend.'
    const bendAt = sample.indexOf('After bend.')
    const items = parseStreamItems(sample, [{ at: bendAt, text: 'Keep it shorter' }])
    expect(items.map((item) => (item.kind === 'bend' ? 'bend' : item.block.kind))).toEqual(['p', 'code', 'bend', 'p'])
    const codeItem = items[1]
    expect(codeItem?.kind === 'block' && codeItem.block.kind === 'code' ? codeItem.block.lang : '').toBe('ts')

    const manyWords = Array.from({ length: 70 }, (_, i) => `word${i}`).join(' ') + ' '
    const longItems = parseStreamItems(manyWords)
    const start = computeWordWindowStart(longItems, 0, RESPONSE_WORD_WINDOW)
    expect(start).toBeGreaterThan(0)
    const tailCount = manyWords.slice(start).trim().split(/\s+/).length
    expect(tailCount).toBe(RESPONSE_WORD_WINDOW)

    expect(extractCompletedSentences('First sentence. Second still writ', false)).toEqual(['First sentence.'])
    expect(extractCompletedSentences('First sentence. Second still writ', true)).toEqual(['First sentence.', 'Second still writ'])
    const bendText = 'Draft before steer\nShort after'
    expect(extractCompletedSentences(bendText, false, [{ at: bendText.indexOf('Short'), text: 'Shorter' }])).toEqual([
      'Draft before steer',
    ])

    expect(formatStreamMeta({ ms: 6400, tokens: 182 }, (n) => `${n} tokens`, 'en-US')).toBe('6.4s · 182 tokens')
  })
})
