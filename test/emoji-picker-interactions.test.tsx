// Focused React/jsdom regression tests for EmojiPicker state transitions: controlled multi-select skin-tone toggle
// & clear(), controlled recent preservation, defaultOpen + loadData, pluggable sync/async search + AbortSignal +
// error fallback, and uppercase iconColor swatch matching.
import * as React from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import {
  EmojiPicker,
  EmojiPickerColor,
  EmojiPickerFooter,
  EmojiPickerHeader,
  EmojiPickerList,
  EmojiPickerPanel,
  EmojiPickerSearch,
  useEmojiPicker,
  type EmojiPickerItem,
  type EmojiPickerSearchFn,
} from '../src/components'
import { applySkinTone, hexcodeToEmoji } from '../src/components/emoji-picker-data'
import { settle } from './helpers'

function ClearControl() {
  const { clear } = useEmojiPicker()
  return (
    <button type="button" onClick={clear}>
      Clear picker
    </button>
  )
}

describe('EmojiPicker state & stability contracts', () => {
  test('multiple mode toggles skin-toned equivalents without duplicates and clear() notifies onValuesChange', async () => {
    const thumbsBase = hexcodeToEmoji('1F44D')
    const thumbsMedium = applySkinTone(thumbsBase, 3)
    const onValuesChange = vi.fn()

    function Harness() {
      const [values, setValues] = React.useState<string[]>([thumbsBase])
      const [tone, setTone] = React.useState<0 | 3>(3)
      return (
        <>
          <button type="button" onClick={() => setTone(0)}>
            Reset tone
          </button>
          <EmojiPicker
            inline
            multiple
            values={values}
            skinTone={tone}
            onValuesChange={(next, item) => {
              onValuesChange(next, item)
              setValues(next)
            }}
            recentStorageKey={null}
            skinToneStorageKey={null}
          >
            <EmojiPickerPanel>
              <EmojiPickerHeader>
                <EmojiPickerSearch />
                <ClearControl />
              </EmojiPickerHeader>
              <EmojiPickerList />
            </EmojiPickerPanel>
          </EmojiPicker>
        </>
      )
    }

    render(<Harness />)
    const search = screen.getByRole('combobox')
    fireEvent.change(search, { target: { value: ':thumbs_up:' } })
    await settle()

    const thumbsOpt = screen.getByRole('option', { name: 'Thumbs up' })
    expect(thumbsOpt.getAttribute('aria-selected')).toBe('true')
    expect(thumbsOpt.getAttribute('data-value')).toBe(thumbsMedium)

    // Clicking the already-selected emoji under a different skin tone deselects instead of adding a duplicate
    fireEvent.click(thumbsOpt)
    expect(onValuesChange).toHaveBeenLastCalledWith([], expect.objectContaining({ shortcode: 'thumbs_up' }))

    // Pick again then verify clear() notifies onValuesChange([], null)
    fireEvent.click(thumbsOpt)
    expect(onValuesChange).toHaveBeenLastCalledWith([thumbsMedium], expect.objectContaining({ value: thumbsMedium }))
    fireEvent.click(screen.getByRole('button', { name: 'Clear picker' }))
    expect(onValuesChange).toHaveBeenLastCalledWith([], null)
  })

  test('controlled recent prop preserves existing history when a new item is picked', async () => {
    const onRecentChange = vi.fn()
    render(
      <EmojiPicker
        inline
        recent={['1F600', '1F525']}
        onRecentChange={onRecentChange}
        recentStorageKey={null}
        skinToneStorageKey={null}
      />,
    )
    const search = screen.getByRole('combobox')
    fireEvent.change(search, { target: { value: ':rocket:' } })
    await settle()
    fireEvent.click(screen.getByRole('option', { name: 'Rocket' }))
    expect(onRecentChange).toHaveBeenCalledWith(['1F680', '1F600', '1F525'])
  })

  test('defaultOpen with loadData starts loading immediately without requiring trigger hover', async () => {
    const loadData = vi.fn<() => Promise<readonly EmojiPickerItem[]>>().mockResolvedValue([
      { id: '1F680', kind: 'emoji', value: hexcodeToEmoji('1F680'), label: 'Rocket', category: 'travel', shortcode: 'rocket' },
    ])
    render(<EmojiPicker defaultOpen loadData={loadData} recentStorageKey={null} skinToneStorageKey={null} />)
    await waitFor(() => expect(loadData).toHaveBeenCalledTimes(1))
    expect(await screen.findByRole('option', { name: 'Rocket' })).toBeTruthy()
  })

  test('pluggable search prop supports sync results, aborts superseded async calls, and warns + falls back on rejection', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const abortedQueries: string[] = []
    let resolveSecond!: (items: readonly EmojiPickerItem[]) => void

    const asyncSearch: EmojiPickerSearchFn = (items, query, { signal }) => {
      signal.addEventListener('abort', () => abortedQueries.push(query))
      if (query === 'fail-now') return Promise.reject(new Error('model offline'))
      if (query === 'first') {
        return new Promise((resolve) => {
          setTimeout(() => resolve(items.filter((i) => i.shortcode === 'fire')), 80)
        })
      }
      if (query === 'second') {
        return new Promise((resolve) => {
          resolveSecond = resolve
        })
      }
      return items.filter((i) => i.shortcode === 'rocket')
    }

    try {
      render(
        <EmojiPicker
          inline
          search={asyncSearch}
          recentStorageKey={null}
          skinToneStorageKey={null}
        />,
      )
      const search = screen.getByRole('combobox')

      // Sync return works without flicker
      fireEvent.change(search, { target: { value: 'sync-hit' } })
      await settle()
      expect(screen.getByRole('option', { name: 'Rocket' })).toBeTruthy()

      // Rapid async queries abort the superseded first call
      fireEvent.change(search, { target: { value: 'first' } })
      fireEvent.change(search, { target: { value: 'second' } })
      expect(abortedQueries).toContain('first')

      const starItem: EmojiPickerItem = {
        id: '2B50',
        kind: 'emoji',
        value: hexcodeToEmoji('2B50'),
        label: 'Star',
        category: 'nature',
        shortcode: 'star',
      }
      resolveSecond([starItem])
      expect(await screen.findByRole('option', { name: 'Star' })).toBeTruthy()

      // Rejected async search warns in dev and falls back to built-in semantic search
      fireEvent.change(search, { target: { value: 'fail-now' } })
      await settle(20)
      expect(warnSpy).toHaveBeenCalled()
    } finally {
      warnSpy.mockRestore()
    }
  })

  test('EmojiPickerColor matches uppercase controlled iconColor and deduplicates duplicate swatches', async () => {
    render(
      <EmojiPicker
        inline
        mode="icon"
        iconColors={['#00857A', '#00857a', '#3F6DD7']}
        iconColor="#00857A"
        recentStorageKey={null}
        skinToneStorageKey={null}
      >
        <EmojiPickerPanel>
          <EmojiPickerFooter>
            <EmojiPickerColor />
          </EmojiPickerFooter>
        </EmojiPickerPanel>
      </EmojiPicker>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Icon colour' }))
    await settle()
    const radios = screen.getAllByRole('menuitemradio')
    // Default + 2 deduplicated swatches = 3 items
    expect(radios).toHaveLength(3)
    expect(radios[1]?.getAttribute('aria-checked')).toBe('true')
  })
})
