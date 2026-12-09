// ResponseStream: pure model edge cases (deterministic 3x3 marks, half-word buffering, bends, nested fenced code blocks,
// sliding word window, bend-aware sentence extraction, meta formatting) and component interactions across streaming,
// stopped, failed and done states, steer/queued chips, Esc overlay/focus guards, Dismiss exit, Copy/Regenerate and Italian words.
import * as React from 'react'
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ITALIAN_WORDS, MotionProvider, WordsProvider } from '../src'
import { ResponseStream } from '../src/components'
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

describe('ResponseStream', () => {
  test('pure stream model handles deterministic marks, half-word buffering, nested fences, bends, sliding window and completed sentences', () => {
    // Deterministic 3x3 pixel mark: stable for same id, vertically symmetric, always 5..7 lit cells.
    const atlas = agentMarkCells('atlas')
    expect(atlas).toHaveLength(9)
    expect(atlas).toEqual(agentMarkCells('atlas'))
    expect(atlas.filter(Boolean).length).toBeGreaterThanOrEqual(5)
    expect(atlas.filter(Boolean).length).toBeLessThanOrEqual(7)
    for (let r = 0; r < 3; r += 1) expect(atlas[r * 3]).toBe(atlas[r * 3 + 2])
    expect(agentMarkCells('atlas')).not.toEqual(agentMarkCells('scribe-2'))

    // Half-word buffering holds trailing partial word while streaming, reveals immediately on space or non-streaming status.
    expect(visibleStreamText('Hello wor', 'streaming')).toBe('Hello ')
    expect(visibleStreamText('Hello world ', 'streaming')).toBe('Hello world ')
    expect(visibleStreamText('Hello wor', 'stopped')).toBe('Hello wor')
    expect(visibleStreamText('Hello wor', 'failed')).toBe('Hello wor')
    expect(visibleStreamText('Hello wor', 'done')).toBe('Hello wor')
    // Inside an open fenced code block, streaming text shows immediately without waiting for spaces.
    expect(visibleStreamText('```ts\nconst answer=42', 'streaming')).toBe('```ts\nconst answer=42')
    // Backticks inside an info string do not open a fence (shared grammar across isInsideOpenFence and parser).
    expect(isInsideOpenFence('```not`fence\nplain')).toBe(false)

    // A 4-backtick outer fence must not close early on an inner 3-backtick line.
    const nestedFence = '````md\n```ts\nconst x = 1\n```\n````'
    expect(isInsideOpenFence('````md\n```ts\nconst x = 1\n```')).toBe(true)
    expect(isInsideOpenFence(nestedFence)).toBe(false)
    const nestedItems = parseStreamItems(nestedFence)
    expect(nestedItems).toHaveLength(1)
    expect(nestedItems[0]?.kind === 'block' && nestedItems[0].block.kind === 'code' ? nestedItems[0].block.text : '').toBe(
      '```ts\nconst x = 1\n```',
    )

    // Bend offsets split sections and fenced code blocks keep language tags.
    const sample = 'First part.\n```ts\nconst x = 1\n```\nAfter bend.'
    const bendAt = sample.indexOf('After bend.')
    const items = parseStreamItems(sample, [{ at: bendAt, text: 'Keep it shorter' }])
    expect(items.map((item) => (item.kind === 'bend' ? 'bend' : item.block.kind))).toEqual(['p', 'code', 'bend', 'p'])
    const codeItem = items[1]
    expect(codeItem?.kind === 'block' && codeItem.block.kind === 'code' ? codeItem.block.lang : '').toBe('ts')

    // Sliding word window caps animated words to RESPONSE_WORD_WINDOW.
    const manyWords = Array.from({ length: 70 }, (_, i) => `word${i}`).join(' ') + ' '
    const longItems = parseStreamItems(manyWords)
    const start = computeWordWindowStart(longItems, 0, RESPONSE_WORD_WINDOW)
    expect(start).toBeGreaterThan(0)
    const tailCount = manyWords.slice(start).trim().split(/\s+/).length
    expect(tailCount).toBe(RESPONSE_WORD_WINDOW)

    // Completed sentences extract whole sentences, flush pre-bend prose cleanly, and flush trailing fragments once finished.
    expect(extractCompletedSentences('First sentence. Second still writ', false)).toEqual(['First sentence.'])
    expect(extractCompletedSentences('First sentence. Second still writ', true)).toEqual(['First sentence.', 'Second still writ'])
    const bendText = 'Draft before steer\nShort after'
    expect(extractCompletedSentences(bendText, false, [{ at: bendText.indexOf('Short'), text: 'Shorter' }])).toEqual([
      'Draft before steer',
    ])

    // Meta formatter outputs seconds and token label.
    expect(formatStreamMeta({ ms: 6400, tokens: 182 }, (n) => `${n} tokens`, 'en-US')).toBe('6.4s · 182 tokens')
  })

  test('ResponseStream drives all four states, Esc overlay/focus guards, chips overflow/remove, bends, Dismiss, Copy/Regenerate, late errors and Italian words', async () => {
    const onStop = vi.fn()
    const onContinue = vi.fn()
    const onRetry = vi.fn()
    const onDismiss = vi.fn()
    const onRemoveSteer = vi.fn()
    const onCopy = vi.fn()
    const onRegenerate = vi.fn()

    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })

    const steer = [
      { id: 's1', kind: 'steer' as const, text: 'Keep it shorter' },
      { id: 'q1', kind: 'queued' as const, text: 'Draft email to finance' },
      { id: 'q2', kind: 'queued' as const, text: 'List feature flags' },
      { id: 'q3', kind: 'queued' as const, text: 'Add rollback thresholds' },
    ]

    const { rerender } = render(
      <div>
        <input aria-label="Draft box" />
        <div role="dialog" data-state="open" aria-label="Settings modal" />
        <ResponseStream
          agent={{ id: 'atlas', name: 'Atlas', color: 'teal' }}
          text="Roll out behind a flag. Watch error rate "
          status="streaming"
          steer={steer}
          onStop={onStop}
          onContinue={onContinue}
          onRetry={onRetry}
          onDismiss={onDismiss}
          onRemoveSteer={onRemoveSteer}
          onCopy={onCopy}
          onRegenerate={onRegenerate}
        />
      </div>,
    )

    const article = screen.getByRole('article', { name: 'Atlas answer' })
    expect(article.getAttribute('data-status')).toBe('streaming')
    expect(article.getAttribute('aria-busy')).toBe('true')
    expect(within(article).getByText('Writing')).toBeTruthy()
    expect(article.querySelector('[data-slot="response-stream-caret"]')).toBeTruthy()
    expect(article.querySelector('[data-slot="response-stream-mark"]')?.getAttribute('data-own-color')).toBe('hue')

    // Chips: first 3 visible (Steer, Next, Queued), 4th folded behind "+ 1 more", expand & remove work.
    const chipList = within(article).getByRole('list', { name: 'Sent while it writes' })
    expect(within(chipList).getAllByRole('listitem')).toHaveLength(3)
    expect(within(chipList).getByText('Steer')).toBeTruthy()
    expect(within(chipList).getByText('Next')).toBeTruthy()
    expect(within(chipList).getByText('Queued')).toBeTruthy()
    fireEvent.click(within(article).getByRole('button', { name: '+ 1 more' }))
    expect(within(chipList).getAllByRole('listitem')).toHaveLength(4)
    fireEvent.click(within(chipList).getByRole('button', { name: 'Remove “Keep it shorter”' }))
    expect(onRemoveSteer).toHaveBeenCalledWith('s1')

    // Esc does NOT stop while an open modal dialog exists in the document.
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onStop).not.toHaveBeenCalled()

    // Once modal closes: Esc inside an input still does NOT stop; Esc from focused Stop button DOES stop and hands focus to Continue.
    rerender(
      <div>
        <input aria-label="Draft box" />
        {null}
        <ResponseStream
          agent={{ id: 'atlas', name: 'Atlas', color: 'teal' }}
          text="Roll out behind a flag. Watch error rate "
          status="streaming"
          steer={steer}
          onStop={onStop}
          onContinue={onContinue}
          onRetry={onRetry}
          onDismiss={onDismiss}
          onRemoveSteer={onRemoveSteer}
          onCopy={onCopy}
          onRegenerate={onRegenerate}
        />
      </div>,
    )
    const input = screen.getByLabelText('Draft box')
    input.focus()
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(onStop).not.toHaveBeenCalled()

    const stopButton = within(article).getByRole('button', { name: /Stop/ })
    stopButton.focus()
    fireEvent.keyDown(stopButton, { key: 'Escape' })
    expect(onStop).toHaveBeenCalledTimes(1)

    // Stopped state: shows Stopped cut divider, hands focus to Continue, renders bend divider and invokes onDismiss.
    const textWithBend = 'Roll out behind a flag.\nIn short: flag it first.'
    const bendOffset = textWithBend.indexOf('In short:')
    rerender(
      <div>
        <input aria-label="Draft box" />
        {null}
        <ResponseStream
          agent={{ id: 'atlas', name: 'Atlas' }}
          text={textWithBend}
          status="stopped"
          bends={[{ at: bendOffset, text: 'Keep it shorter' }]}
          onContinue={onContinue}
          onDismiss={onDismiss}
        />
      </div>,
    )
    expect(article.getAttribute('aria-busy')).toBeNull()
    expect(article.querySelector('[data-slot="response-stream-caret"]')).toBeNull()
    expect(within(article).getByRole('separator', { name: 'Changed course: Keep it shorter' })).toBeTruthy()
    expect(within(article).getByText('Stopped')).toBeTruthy()
    expect(article.querySelector('[data-slot="response-stream-sr-status"]')?.textContent).toBe('Answer stopped')
    const continueButton = within(article).getByRole('button', { name: 'Continue' })
    expect(document.activeElement).toBe(continueButton)
    fireEvent.click(continueButton)
    expect(onContinue).toHaveBeenCalledTimes(1)
    fireEvent.click(within(article).getByRole('button', { name: 'Dismiss' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)

    // Failed state: entering failed without error announces generic failure; late-arriving error text re-announces the reason.
    rerender(
      <div>
        <input aria-label="Draft box" />
        {null}
        <ResponseStream
          agent={{ id: 'atlas', name: 'Atlas' }}
          text={textWithBend}
          status="failed"
          onRetry={onRetry}
        />
      </div>,
    )
    expect(article.querySelector('[data-slot="response-stream-sr-status"]')?.textContent).toBe('Answer failed')
    rerender(
      <div>
        <input aria-label="Draft box" />
        {null}
        <ResponseStream
          agent={{ id: 'atlas', name: 'Atlas' }}
          text={textWithBend}
          status="failed"
          error="Rate limit – the model is busy."
          onRetry={onRetry}
        />
      </div>,
    )
    expect(within(article).getByText('Failed')).toBeTruthy()
    expect(within(article).getByText('Rate limit – the model is busy.')).toBeTruthy()
    expect(article.querySelector('[data-slot="response-stream-sr-status"]')?.textContent).toBe(
      'Answer failed – Rate limit – the model is busy.',
    )
    fireEvent.click(within(article).getByRole('button', { name: 'Retry' }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    // Done state: Copy copies text and fires onCopy, Regenerate fires onRegenerate, meta renders, fenced code has aria-label.
    const finalText = 'Ready to ship.\n```ts\nexport const flag = true\n```\n```\nplain snippet\n```'
    rerender(
      <div>
        <input aria-label="Draft box" />
        {null}
        <ResponseStream
          agent={{ id: 'atlas', name: 'Atlas' }}
          text={finalText}
          status="done"
          meta={{ ms: 6400, tokens: 182 }}
          onCopy={onCopy}
          onRegenerate={onRegenerate}
        />
      </div>,
    )
    const codeBlocks = article.querySelectorAll<HTMLPreElement>('[data-slot="response-stream-code"] pre')
    expect(codeBlocks).toHaveLength(2)
    expect(codeBlocks[0]?.getAttribute('aria-label')).toBe('ts')
    expect(codeBlocks[1]?.getAttribute('aria-label')).toBe('Code')
    expect(article.querySelector('[data-slot="response-stream-meta"]')?.textContent).toContain('182 tokens')
    expect(article.querySelector('[data-slot="response-stream-sr-status"]')?.textContent).toBe('Answer finished')
    await act(async () => {
      fireEvent.click(within(article).getByRole('button', { name: 'Copy answer' }))
    })
    expect(writeText).toHaveBeenCalledWith(finalText)
    expect(onCopy).toHaveBeenCalledWith(finalText)
    fireEvent.click(within(article).getByRole('button', { name: 'Regenerate answer' }))
    expect(onRegenerate).toHaveBeenCalledTimes(1)

    // Italian localization renders translated chrome and status labels.
    rerender(
      <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
        <MotionProvider animated={false}>
          <ResponseStream agent={{ id: 'atlas', name: 'Atlas' }} text="" status="streaming" onStop={onStop} />
        </MotionProvider>
      </WordsProvider>,
    )
    const italianArticle = screen.getByRole('article', { name: 'Risposta di Atlas' })
    expect(within(italianArticle).getByText('Scrive')).toBeTruthy()
    expect(within(italianArticle).getByRole('button', { name: /Interrompi/ })).toBeTruthy()
  })
})
