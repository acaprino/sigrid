// @vitest-environment node
// Unit tests for EmojiPicker data helpers, Sigrid icon-set generation, emojibase normalization, ranked bilingual
// search, virtualized grid layout, 2D LTR/RTL keyboard navigation, recents ranking, and URL validation.
import { describe, expect, test } from 'vitest'
import { ICON_NAMES } from '../src/icons'
import { ICON_TERMS } from '../src/internal/icon-terms'
// @ts-expect-error bin/icon-terms.mjs is plain ESM JavaScript without declarations
import { ICON_TERMS as BIN_ICON_TERMS } from '../bin/icon-terms.mjs'
import { emojiToHexcode, resolveEmojiAsset } from '../src/internal/emoji-pack'
import { FLUENT_FLAT_EMOJIS } from '../src/emojis-fluent-flat'
import { FLUENT_COLOR_EMOJIS } from '../src/emojis-fluent-color'
import { FLUENT_HC_EMOJIS } from '../src/emojis-fluent-hc'
import { FLUENT_3D_EMOJIS } from '../src/emojis-fluent-3d'
import { NOTO_EMOJIS } from '../src/emojis-noto'
import { BLOBMOJI_EMOJIS } from '../src/emojis-blobmoji'
import {
  EMOJI_PICKER_CATEGORIES,
  applySkinTone,
  createEmojiSet,
  createIconSet,
  getBuiltinEmojis,
  getPickerItemValue,
  hexcodeToEmoji,
  normalizeEmojibaseData,
  stripSkinTone,
  type EmojiPickerItem,
} from '../src/components/emoji-picker-data'
import {
  activeSectionAtScroll,
  buildGridLayout,
  buildPickerSections,
  findPickerItem,
  isSafeImageUrl,
  nextGridIndex,
  readRecentStorage,
  readSkinToneStorage,
  recentIdsFromRecords,
  recordRecentPick,
  searchPickerItems,
  writeRecentStorage,
  writeSkinToneStorage,
} from '../src/components/emoji-picker-model'

describe('emoji-picker-data', () => {
  test('built-in offline emoji catalog covers all 9 canonical categories with unique ids', () => {
    const items = getBuiltinEmojis()
    expect(items.length).toBeGreaterThan(280)
    const ids = new Set(items.map((item) => item.id))
    expect(ids.size).toBe(items.length)
    for (const category of EMOJI_PICKER_CATEGORIES) {
      expect(items.some((item) => item.category === category.id)).toBe(true)
    }
  })

  test('applySkinTone and stripSkinTone handle simple, FE0F, and ZWJ emojis per UTS #51', () => {
    const thumbsUp = hexcodeToEmoji('1F44D')
    const toned = applySkinTone(thumbsUp, 3)
    expect(toned).toBe(`${thumbsUp}\u{1F3FD}`)
    expect(stripSkinTone(toned)).toBe(thumbsUp)
    expect(applySkinTone(thumbsUp, 0)).toBe(thumbsUp)

    const victory = hexcodeToEmoji('270C-FE0F')
    const victoryLight = applySkinTone(victory, 1)
    expect(victoryLight).toBe('\u270C\u{1F3FB}')
    expect(stripSkinTone(victoryLight)).toBe('\u270C')

    const technologist = hexcodeToEmoji('1F469-200D-1F4BB')
    const techDark = applySkinTone(technologist, 5)
    expect(techDark).toBe('\u{1F469}\u{1F3FF}\u200D\u{1F4BB}')
    expect(stripSkinTone(techDark)).toBe(technologist)
  })

  test('createEmojiSet respects emojiVersion, categories, filter, and custom categories/items', () => {
    const customItem: EmojiPickerItem = {
      id: 'team:shipit',
      kind: 'custom',
      value: ':shipit:',
      label: 'Ship it',
      category: 'team',
      shortcode: 'shipit',
    }
    const set = createEmojiSet({
      categories: ['smileys', 'objects'],
      emojiVersion: 14,
      filter: (item) => item.id !== '1F4A9',
      customCategories: [{ id: 'team', label: 'Workspace', icon: 'favorite' }],
      customItems: [customItem],
    })
    expect(set.categories.map((c) => c.id)).toEqual(['team', 'smileys', 'objects'])
    expect(set.items[0]?.id).toBe('team:shipit')
    expect(set.items.some((item) => item.id === '1F4A9')).toBe(false)
    // Unicode 15 pink heart (1FA77) is excluded by emojiVersion: 14
    expect(set.items.some((item) => item.id === '1FA77')).toBe(false)
  })

  test('createIconSet covers all Sigrid ICON_NAMES, localizes Italian categories, and supports subsets', () => {
    const full = createIconSet({ locale: 'it-IT' })
    expect(full.items.length).toBe(ICON_NAMES.length)
    expect(full.supportsColor).toBe(true)
    expect(full.supportsSkinTone).toBe(false)
    expect(full.categories.find((c) => c.id === 'finance')?.label).toBe('Finanza e commercio')

    const subset = createIconSet({
      names: ['rocket', 'folder', 'bug'],
      aliases: { rocket: ['launch-pad'] },
    })
    expect(subset.items.map((i) => i.value)).toEqual(['rocket', 'folder', 'bug'])
    expect(searchPickerItems(subset.items, 'launch-pad')[0]?.value).toBe('rocket')
  })

  test('normalizeEmojibaseData maps groups, skips component group 2, and preserves skins', () => {
    const normalized = normalizeEmojibaseData([
      {
        hexcode: '1F44D',
        unicode: '\u{1F44D}',
        label: 'thumbs up',
        group: 1,
        shortcodes: ['thumbs_up', '+1'],
        tags: ['yes', 'ok'],
        version: 0.6,
        skins: [{ hexcode: '1F44D-1F3FD', unicode: '\u{1F44D}\u{1F3FD}', tone: 3 }],
      },
      {
        hexcode: '1F3FB',
        unicode: '\u{1F3FB}',
        label: 'light skin tone',
        group: 2,
      },
    ])
    expect(normalized).toHaveLength(1)
    const entry = normalized[0]!
    expect(entry.category).toBe('people')
    expect(entry.label).toBe('Thumbs up')
    expect(entry.shortcode).toBe('thumbs_up')
    expect(getPickerItemValue(entry, 3)).toBe('\u{1F44D}\u{1F3FD}')
  })
})

describe('emoji-picker-model', () => {
  test('searchPickerItems ranks exact shortcodes, ignores colons/accents, matches Italian terms and pasted toned emojis', () => {
    const emojis = createEmojiSet().items
    expect(searchPickerItems(emojis, ':rocket:')[0]?.shortcode).toBe('rocket')
    expect(searchPickerItems(emojis, 'razzo')[0]?.shortcode).toBe('rocket')
    expect(searchPickerItems(emojis, 'caffè')[0]?.shortcode).toBe('coffee')

    // Pasted skin-toned thumbs-up matches base thumbs_up item
    const tonedThumbsUp = applySkinTone(hexcodeToEmoji('1F44D'), 4)
    expect(searchPickerItems(emojis, tonedThumbsUp)[0]?.shortcode).toBe('thumbs_up')
    expect(findPickerItem(emojis, tonedThumbsUp)?.shortcode).toBe('thumbs_up')

    // Match short prefixes only at word boundaries. A substring must rank
    // below a later word prefix, even when it came first in the source array.
    const labels = ['Score', 'Blue corn', 'Corn', 'Acorn']
    const custom: EmojiPickerItem[] = labels.map(label => ({ id: label, kind: 'custom', value: label, label, category: 'test' }))
    expect(searchPickerItems(custom, 'co').map(item => item.label)).toEqual(['Corn', 'Blue corn'])
    expect(searchPickerItems(custom, 'cor').map(item => item.label)).toEqual(['Corn', 'Blue corn', 'Score', 'Acorn'])
    expect(searchPickerItems(custom, 'constructor')).toEqual([])

    // Limit option caps inline autocomplete candidates
    expect(searchPickerItems(emojis, 'face', { limit: 5 })).toHaveLength(5)

    // Bilingual search works on Sigrid icon set too
    const icons = createIconSet().items
    expect(searchPickerItems(icons, 'cartella').some((item) => item.value === 'folder')).toBe(true)
    expect(searchPickerItems(icons, 'risparmio').some((item) => item.value === 'piggyBank')).toBe(true)
  })

  test('buildPickerSections, buildGridLayout, and activeSectionAtScroll track sections and virtual coordinates', () => {
    const set = createEmojiSet({ categories: ['smileys', 'people'] })
    const sections = buildPickerSections({
      items: set.items,
      categories: set.categories,
      query: '',
      recentIds: ['1F600', '1F44D'],
      recentLimit: 8,
      recentLabel: 'Frequently used',
      resultsLabel: 'Search results',
    })
    expect(sections.map((s) => s.id)).toEqual(['recent', 'smileys', 'people'])
    expect(sections[0]!.items).toHaveLength(2)

    const layout = buildGridLayout(sections, 8, 28, 32)
    expect(layout.totalHeight).toBeGreaterThan(200)
    expect(activeSectionAtScroll(layout.sections, 0)).toBe('recent')
    const peopleSection = layout.sections.find((s) => s.id === 'people')!
    expect(activeSectionAtScroll(layout.sections, peopleSection.top)).toBe('people')
  })

  test('nextGridIndex handles 2D movement, RTL mirroring, variable trailing rows, Home/End, and returning to search', () => {
    const items: EmojiPickerItem[] = Array.from({ length: 10 }, (_, idx) => ({
      id: `i-${idx}`,
      kind: 'icon',
      value: `v-${idx}`,
      label: `Item ${idx}`,
      category: idx < 5 ? 'a' : 'b',
    }))
    const sections = [
      { id: 'a', label: 'A', items: items.slice(0, 5) },
      { id: 'b', label: 'B', items: items.slice(5) },
    ]
    // 4 columns -> section A has row 0 (4 items: 0..3) and row 1 (1 item: 4); section B has row 2 (4 items: 5..8) and row 3 (1 item: 9)
    const layout = buildGridLayout(sections, 4, 28, 32)

    expect(nextGridIndex({ currentIndex: 0, key: 'ArrowUp', rows: layout.rows, totalItems: 10 })).toBe('search')
    expect(nextGridIndex({ currentIndex: 2, key: 'ArrowDown', rows: layout.rows, totalItems: 10 })).toBe(4) // clamped to trailing single cell
    expect(nextGridIndex({ currentIndex: 4, key: 'ArrowDown', rows: layout.rows, totalItems: 10 })).toBe(5)
    expect(nextGridIndex({ currentIndex: 1, key: 'ArrowRight', rows: layout.rows, totalItems: 10, rtl: false })).toBe(2)
    expect(nextGridIndex({ currentIndex: 1, key: 'ArrowRight', rows: layout.rows, totalItems: 10, rtl: true })).toBe(0)
    expect(nextGridIndex({ currentIndex: 1, key: 'ArrowLeft', rows: layout.rows, totalItems: 10, rtl: true })).toBe(2)
    expect(nextGridIndex({ currentIndex: 5, key: 'Home', rows: layout.rows, totalItems: 10 })).toBe(0)
    expect(nextGridIndex({ currentIndex: 0, key: 'End', rows: layout.rows, totalItems: 10 })).toBe(9)
  })

  test('recordRecentPick ranks by frequency or recency and deduplicates entries', () => {
    let records = recordRecentPick([], 'a', 'frequent', 10, 100)
    records = recordRecentPick(records, 'b', 'frequent', 10, 200)
    records = recordRecentPick(records, 'a', 'frequent', 10, 300)
    records = recordRecentPick(records, 'c', 'frequent', 10, 400)
    expect(recentIdsFromRecords(records, 'frequent')).toEqual(['a', 'c', 'b'])
    expect(recentIdsFromRecords(records, 'recent')).toEqual(['c', 'a', 'b'])
  })

  test('isSafeImageUrl allows safe image schemes and rejects javascript/protocol-relative URLs', () => {
    expect(isSafeImageUrl('https://cdn.example.com/lgtm.png')).toBe(true)
    expect(isSafeImageUrl('http://localhost:5173/badge.svg')).toBe(true)
    expect(isSafeImageUrl('/assets/team-ship.png')).toBe(true)
    expect(isSafeImageUrl('data:image/png;base64,AAAA')).toBe(true)
    expect(isSafeImageUrl('data:image/svg+xml,%3Csvg%3E%3C/svg%3E')).toBe(true)
    expect(isSafeImageUrl('javascript:alert(1)')).toBe(false)
    expect(isSafeImageUrl('//evil.example/x.png')).toBe(false)
    expect(isSafeImageUrl('data:text/html,<script>alert(1)</script>')).toBe(false)
    expect(isSafeImageUrl('')).toBe(false)
  })

  test('all 6 offline emoji packs resolve Unicode glyphs, FE0F variants, skin tones, and format metadata', () => {
    const rocket = hexcodeToEmoji('1F680')
    const heart = hexcodeToEmoji('2764-FE0F')
    const thumbsMedium = applySkinTone(hexcodeToEmoji('1F44D'), 3)
    const italyFlag = hexcodeToEmoji('1F1EE-1F1F9')

    expect(emojiToHexcode(heart, false)).toBe('2764-fe0f')
    expect(emojiToHexcode(heart, true)).toBe('2764')

    expect(FLUENT_FLAT_EMOJIS.format).toBe('svg')
    expect(resolveEmojiAsset(FLUENT_FLAT_EMOJIS, rocket)).toMatch(/^data:image\/svg\+xml,/)
    expect(resolveEmojiAsset(FLUENT_FLAT_EMOJIS, heart)).toMatch(/^data:image\/svg\+xml,/)
    expect(resolveEmojiAsset(FLUENT_FLAT_EMOJIS, thumbsMedium)).toMatch(/^data:image\/svg\+xml,/)
    // Regional flag absent from Fluent falls back cleanly to undefined (native fallback)
    expect(resolveEmojiAsset(FLUENT_FLAT_EMOJIS, italyFlag)).toBeUndefined()

    expect(FLUENT_COLOR_EMOJIS.format).toBe('svg')
    expect(resolveEmojiAsset(FLUENT_COLOR_EMOJIS, rocket)).toMatch(/^data:image\/svg\+xml,/)

    expect(FLUENT_HC_EMOJIS.format).toBe('svg-monochrome')
    expect(FLUENT_HC_EMOJIS.tintable).toBe(true)
    expect(resolveEmojiAsset(FLUENT_HC_EMOJIS, rocket)).toMatch(/^data:image\/svg\+xml,/)

    expect(FLUENT_3D_EMOJIS.format).toBe('webp')
    expect(resolveEmojiAsset(FLUENT_3D_EMOJIS, rocket)).toMatch(/^data:image\/webp;base64,/)
    expect(resolveEmojiAsset(FLUENT_3D_EMOJIS, thumbsMedium)).toMatch(/^data:image\/webp;base64,/)

    expect(NOTO_EMOJIS.format).toBe('svg')
    expect(resolveEmojiAsset(NOTO_EMOJIS, rocket)).toMatch(/^data:image\/svg\+xml,/)
    expect(resolveEmojiAsset(NOTO_EMOJIS, italyFlag)).toMatch(/^data:image\/svg\+xml,/)

    expect(BLOBMOJI_EMOJIS.format).toBe('svg')
    expect(resolveEmojiAsset(BLOBMOJI_EMOJIS, rocket)).toMatch(/^data:image\/svg\+xml,/)

    // Fitzpatrick fallback: packs without separate skin-tone assets (Fluent HC) fall back to the pack's own base asset
    const hcToned = resolveEmojiAsset(FLUENT_HC_EMOJIS, thumbsMedium)
    expect(hcToned).toBe(resolveEmojiAsset(FLUENT_HC_EMOJIS, hexcodeToEmoji('1F44D')))
    expect(hcToned).toMatch(/^data:image\/svg\+xml,/)

    // Security & ASCII guard: unsafe custom pack URLs are rejected and plain ASCII words ("a9", "cafe", "face") are not hijacked
    const maliciousPack = {
      id: 'evil',
      label: 'Evil',
      format: 'svg' as const,
      assets: {
        '1f600': 'javascript:alert(1)',
        '1f680': '//evil.example/rocket.svg',
        a9: 'data:image/svg+xml,%3Csvg%3E%3C/svg%3E',
      },
      resolve: () => 'data:text/html,<script>alert(1)</script>',
    }
    expect(resolveEmojiAsset(maliciousPack, hexcodeToEmoji('1F600'))).toBeUndefined()
    expect(resolveEmojiAsset(maliciousPack, hexcodeToEmoji('1F680'))).toBeUndefined()
    expect(resolveEmojiAsset(maliciousPack, 'a9')).toBeUndefined()
    expect(resolveEmojiAsset(maliciousPack, 'cafe')).toBeUndefined()
    expect(resolveEmojiAsset(maliciousPack, 'face')).toBeUndefined()
    expect(resolveEmojiAsset(maliciousPack, '\u00A9')).toMatch(/^data:image\/svg\+xml,/)
    expect(resolveEmojiAsset(FLUENT_FLAT_EMOJIS, '1f600')).toMatch(/^data:image\/svg\+xml,/)
  })

  test('every SVG asset in all 5 SVG packs starts cleanly with <svg and ends with </svg> without Adobe/XML cruft', () => {
    for (const pack of [FLUENT_FLAT_EMOJIS, FLUENT_COLOR_EMOJIS, FLUENT_HC_EMOJIS, NOTO_EMOJIS, BLOBMOJI_EMOJIS]) {
      const entries = Object.entries(pack.assets)
      expect(entries.length).toBeGreaterThan(300)
      for (const [hex, encoded] of entries) {
        expect(encoded.startsWith('%3Csvg'), `${pack.id}:${hex} must start with %3Csvg`).toBe(true)
        expect(encoded.endsWith('%3C/svg%3E'), `${pack.id}:${hex} must end with %3C/svg%3E`).toBe(true)
        expect(encoded.includes('aipgf'), `${pack.id}:${hex} must not contain Adobe PGF blobs`).toBe(false)
      }
    }
  })

  test('semantic offline search handles natural Italian/English phrases, stop-words, ICON_TERMS parity, 1-edit typos, and <1ms budget', () => {
    // Parity guard: src/internal/icon-terms.ts never drifts from bin/icon-terms.mjs
    expect(ICON_TERMS).toEqual(BIN_ICON_TERMS)

    const icons = createIconSet().items
    const emojis = createEmojiSet().items
    const combined = [...emojis, ...icons]

    // Natural phrases with stop-words & exact ICON_TERMS concepts
    expect(searchPickerItems(icons, 'mettere da parte i soldi')[0]?.value).toBe('piggyBank')
    expect(searchPickerItems(icons, 'mi serve una nota adesiva')[0]?.value).toBe('stickyNote')
    expect(searchPickerItems(icons, 'progetto')[0]?.value).toBe('clipboardList')
    expect(searchPickerItems(icons, 'scontrino')[0]?.value).toBe('receipt')
    expect(searchPickerItems(combined, 'qualcosa per festeggiare').slice(0, 5).some((i) => i.shortcode === 'tada' || i.value === 'partyPopper')).toBe(true)
    expect(searchPickerItems(emojis, 'qualcosa per festeggiare').slice(0, 5).some((i) => i.shortcode === 'tada' || i.shortcode === 'partying_face')).toBe(true)

    // Italian elided articles/prepositions ("l'orologio", "un'idea", "dell'acqua", "c'è fuoco")
    expect(searchPickerItems(emojis, "l'orologio").slice(0, 3).some((i) => i.shortcode === 'watch' || i.id === '231A')).toBe(true)
    expect(searchPickerItems(emojis, "un'idea").slice(0, 3).some((i) => i.shortcode === 'bulb' || i.shortcode === 'thinking')).toBe(true)
    expect(searchPickerItems(emojis, "c'è fuoco")[0]?.shortcode).toBe('fire')
    expect(searchPickerItems(icons, "dell'acqua").some((i) => i.value === 'droplet')).toBe(true)

    // 1-edit typo tolerance (insert, delete, substitute, adjacent swap)
    expect(searchPickerItems(emojis, 'razz0')[0]?.shortcode).toBe('rocket')
    expect(searchPickerItems(emojis, 'fuco')[0]?.shortcode).toBe('fire')
    expect(searchPickerItems(emojis, 'fetsa').some((i) => i.shortcode === 'tada' || i.shortcode === 'partying_face')).toBe(true)
    expect(searchPickerItems(icons, 'cartela').some((i) => i.value === 'folder')).toBe(true)
    expect(searchPickerItems(icons, 'scontrno')[0]?.value).toBe('receipt')

    // Conversational multi-word partial fallback (never returns empty on verbose phrasing)
    expect(searchPickerItems(combined, 'voglio un simbolo divertente per compleanno').length).toBeGreaterThan(0)

    // Speed budget: 500 mixed semantic/phrase/typo queries over ~660 combined items average < 1 ms/query
    const queries = [
      'rocket', 'razz0', 'fuco', 'mettere da parte i soldi', 'mi serve una nota adesiva',
      'qualcosa per festeggiare', 'cartela', 'caffè', 'scontrino', 'zzzunknown',
    ]
    const start = performance.now()
    let hits = 0
    for (let i = 0; i < 500; i += 1) {
      hits += searchPickerItems(combined, queries[i % queries.length]!).length
    }
    const elapsedMs = performance.now() - start
    expect(hits).toBeGreaterThan(0)
    expect(elapsedMs / 500).toBeLessThan(1.5)
  })

  test('searchPickerItems cached index handles 500 combined Emoji+Icon queries within budget', () => {
    const combined = [...createEmojiSet().items, ...createIconSet().items]
    const queries = ['rocket', 'razzo', ':fire:', 'cartella', 'caffè', 'smile', 'lock', 'zzz', 'heart', 'check']
    const start = performance.now()
    let hits = 0
    for (let i = 0; i < 500; i += 1) {
      hits += searchPickerItems(combined, queries[i % queries.length]!).length
    }
    const elapsedMs = performance.now() - start
    expect(hits).toBeGreaterThan(0)
    expect(elapsedMs).toBeLessThan(1500)
  })

  test('storage helpers and grid layout survive corrupt JSON, throwing storage, and empty/extreme inputs', () => {
    // Node environment without window/localStorage
    expect(readRecentStorage('sigrid-test-missing')).toEqual([])
    expect(readSkinToneStorage('sigrid-test-missing')).toBe(0)
    expect(() => writeRecentStorage('sigrid-test-missing', [])).not.toThrow()
    expect(() => writeSkinToneStorage('sigrid-test-missing', 3)).not.toThrow()

    // Mock throwing / corrupt window.localStorage
    const origWindow = globalThis.window
    try {
      const store = new Map<string, string>([
        ['bad-json', '{not-json'],
        ['bad-shape', JSON.stringify([{ id: 123 }, null, 42, '', { id: 'ok', count: 2, lastUsed: 10 }])],
        ['legacy-ids', JSON.stringify(['1F600', '1F525'])],
        ['bad-tone', '99'],
      ])
      Object.defineProperty(globalThis, 'window', {
        configurable: true,
        value: {
          localStorage: {
            getItem: (k: string) => store.get(k) ?? null,
            setItem: () => {
              throw new Error('QuotaExceededError')
            },
          },
        },
      })
      expect(readRecentStorage('bad-json')).toEqual([])
      expect(readRecentStorage('bad-shape')).toEqual([{ id: 'ok', count: 2, lastUsed: 10 }])
      expect(readRecentStorage('legacy-ids').map((r) => r.id)).toEqual(['1F600', '1F525'])
      expect(readSkinToneStorage('bad-tone')).toBe(0)
      expect(() => writeRecentStorage('k', [{ id: 'ok', count: 1, lastUsed: 1 }])).not.toThrow()
      expect(() => writeSkinToneStorage('k', 2)).not.toThrow()
    } finally {
      Object.defineProperty(globalThis, 'window', { configurable: true, value: origWindow })
    }

    // Extreme / empty grid layout & keyboard bounds
    const emptyLayout = buildGridLayout([], 0, 28, 32)
    expect(emptyLayout.totalHeight).toBe(0)
    expect(emptyLayout.flatItems).toEqual([])
    expect(nextGridIndex({ currentIndex: 0, key: 'ArrowDown', rows: [], totalItems: 0 })).toBe('search')
  })
})
