// Isolated bench for `EmojiPicker` (popover + inline, EmojiProvider offline packs, Emoji + Sigrid Icon sets, custom
// sets, search, categories, Fitzpatrick skin tones, icon/HC colour swatches, keyboard navigation, returnFocus, portal
// escape, and async retry).
import * as React from 'react'
import { COLORS, EmojiProvider, type EmojiPack, type EmojiPackId } from '../../src/index'
import { Badge, Button, Cluster, Column, Heading, Icon, Input, Separator, Text } from '../../src/primitives'
import {
  Dialog,
  EmojiPicker,
  EmojiPickerContent,
  EmojiPickerTrigger,
  EmojiPickerValue,
  createEmojiSet,
  createIconSet,
  FormField,
  type EmojiPickerItem,
} from '../../src/components'

const CUSTOM_WORKSPACE_ITEMS: readonly EmojiPickerItem[] = [
  {
    id: 'ws:shipit',
    kind: 'custom',
    value: ':shipit:',
    label: 'Ship it',
    category: 'workspace',
    shortcode: 'shipit',
    keywords: ['deploy', 'release'],
    render: () => <Badge variant="secondary">SHIP</Badge>,
  },
]

async function loadBenchEmojiPack(id: EmojiPackId): Promise<EmojiPack | undefined> {
  switch (id) {
    case 'fluent-flat': return (await import('../../src/emojis-fluent-flat')).FLUENT_FLAT_EMOJIS
    case 'fluent-color': return (await import('../../src/emojis-fluent-color')).FLUENT_COLOR_EMOJIS
    case 'fluent-hc': return (await import('../../src/emojis-fluent-hc')).FLUENT_HC_EMOJIS
    case 'fluent-3d': return (await import('../../src/emojis-fluent-3d')).FLUENT_3D_EMOJIS
    case 'noto': return (await import('../../src/emojis-noto')).NOTO_EMOJIS
    case 'blobmoji': return (await import('../../src/emojis-blobmoji')).BLOBMOJI_EMOJIS
    case 'native': return undefined
  }
}

export default function EmojiPickerBench() {
  const [packId, setPackId] = React.useState<EmojiPackId>('native')
  const [loadedPack, setLoadedPack] = React.useState<EmojiPack | undefined>(undefined)
  const [mark, setMark] = React.useState<string | null>('\u{1F680}')
  const [markColor, setMarkColor] = React.useState<string | null>(null)
  const [disabled, setDisabled] = React.useState(false)
  const [invalid, setInvalid] = React.useState(false)
  const [lastPick, setLastPick] = React.useState<string>('none')
  const [pickCount, setPickCount] = React.useState(0)

  const [inlineVal, setInlineVal] = React.useState<string | null>('\u{1F600}')
  const [inlineTint, setInlineTint] = React.useState<string | null>(COLORS[10])
  const [iconVal, setIconVal] = React.useState<string | null>('rocket')
  const [iconColor, setIconColor] = React.useState<string | null>(COLORS[10])
  const [clippedVal, setClippedVal] = React.useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dialogVal, setDialogVal] = React.useState<string | null>('\u{1F44D}')
  const [customSearchVal, setCustomSearchVal] = React.useState<string | null>(null)
  const [composerText, setComposerText] = React.useState('')
  const composerRef = React.useRef<HTMLInputElement | null>(null)

  React.useEffect(() => {
    let active = true
    void loadBenchEmojiPack(packId).then((pack) => {
      if (active) setLoadedPack(pack)
    })
    return () => {
      active = false
    }
  }, [packId])

  const asyncAttempts = React.useRef(0)
  const loadAsyncData = React.useCallback(async () => {
    asyncAttempts.current += 1
    if (asyncAttempts.current === 1) throw new Error('Simulated offline error')
    return [
      { id: '1F525', kind: 'emoji' as const, value: '\u{1F525}', label: 'Fire', category: 'nature', shortcode: 'fire' },
      { id: '1F680', kind: 'emoji' as const, value: '\u{1F680}', label: 'Rocket', category: 'travel', shortcode: 'rocket' },
    ]
  }, [])

  const customSemanticSearch = React.useCallback(
    async (
      items: readonly EmojiPickerItem[],
      query: string,
      { signal }: { readonly setId: string; readonly signal: AbortSignal },
    ) => {
      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(resolve, 25)
        signal.addEventListener('abort', () => {
          window.clearTimeout(timer)
          reject(new DOMException('Aborted', 'AbortError'))
        })
      })
      if (query.trim().toLowerCase() === 'vector-rocket') {
        return items.filter((item) => item.shortcode === 'rocket' || item.value === 'rocket')
      }
      return []
    },
    [],
  )

  const customSets = React.useMemo(
    () => [
      createEmojiSet({
        id: 'ws-emoji',
        label: 'Workspace',
        customCategories: [{ id: 'workspace', label: 'Workspace', icon: 'favorite' }],
        customItems: CUSTOM_WORKSPACE_ITEMS,
      }),
      createIconSet({
        id: 'ws-icons',
        label: 'Icons',
        names: ['rocket', 'folder', 'code', 'bug', 'tasks', 'flag', 'lock', 'globe'],
      }),
    ],
    [],
  )

  return (
    <EmojiProvider pack={loadedPack}>
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>EmojiPicker bench</Heading>
        <Text variant="muted" data-testid="emoji-picker-telemetry">
          pack:{loadedPack?.id ?? 'native'} mark:{mark ?? 'null'} color:{markColor ?? 'none'} inline:{inlineVal ?? 'null'} icon:{iconVal ?? 'null'} last:{lastPick} count:{pickCount}
        </Text>
      </Column>

      {/* Emoji artwork pack switcher */}
      <Cluster gap="xs" wrap>
        {(['native', 'fluent-flat', 'fluent-hc', 'fluent-3d', 'noto', 'blobmoji'] as const).map((id) => (
          <Button
            key={id}
            type="button"
            size="sm"
            variant={packId === id ? 'default' : 'outline'}
            onClick={() => setPackId(id)}
          >
            Pack: {id}
          </Button>
        ))}
      </Cluster>

      {/* Primary popover picker supporting both Emojis and Sigrid Icons */}
      <Column gap="sm">
        <Heading level={2}>Popover flexible picker (Emoji + Icons)</Heading>
        <EmojiPicker
          aria-label="Symbol mark"
          mode="both"
          searchAllSets
          value={mark}
          onValueChange={(next) => setMark(next)}
          onItemSelect={(item) => {
            setLastPick(item.value)
            setPickCount((n) => n + 1)
          }}
          iconColors={COLORS.slice(0, 6)}
          iconColor={markColor}
          onIconColorChange={setMarkColor}
          disabled={disabled}
          invalid={invalid}
          recentStorageKey="sigrid-bench-emoji-recent"
          skinToneStorageKey="sigrid-bench-emoji-skin"
        />
        <FormField label="Folder mark">
          <EmojiPicker value={clippedVal} onValueChange={(next) => setClippedVal(next)} recentStorageKey={null} skinToneStorageKey={null} />
        </FormField>
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" aria-pressed={disabled} onClick={() => setDisabled((v) => !v)}>
            Toggle disabled
          </Button>
          <Button variant="outline" size="sm" aria-pressed={invalid} onClick={() => setInvalid((v) => !v)}>
            Toggle invalid
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setMark(null)}>
            Clear mark
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Inline emoji picker */}
      <Column gap="sm">
        <Heading level={2}>Inline emoji picker</Heading>
        <EmojiPicker
          inline
          aria-label="Inline emojis"
          value={inlineVal}
          onValueChange={(next) => setInlineVal(next)}
          iconColors={COLORS.slice(0, 6)}
          iconColor={inlineTint}
          onIconColorChange={setInlineTint}
          recentStorageKey={null}
          skinToneStorageKey={null}
        />
      </Column>

      <Separator decorative />

      {/* Inline Sigrid icon-set picker */}
      <Column gap="sm">
        <Heading level={2}>Inline Sigrid icon set</Heading>
        <EmojiPicker
          inline
          mode="icon"
          aria-label="Inline icons"
          value={iconVal}
          onValueChange={(next) => setIconVal(next)}
          iconColors={COLORS.slice(0, 6)}
          iconColor={iconColor}
          onIconColorChange={setIconColor}
          recentStorageKey={null}
          skinToneStorageKey={null}
        />
      </Column>

      <Separator decorative />

      {/* Composer returnFocus + overflow:hidden portal escape + async error/retry */}
      <Column gap="sm">
        <Heading level={2}>Composer, custom sets, portal escape and async retry</Heading>
        <Cluster gap="xs" wrap={false}>
          <Input
            ref={composerRef}
            aria-label="Composer field"
            value={composerText}
            onChange={(e) => setComposerText(e.target.value)}
          />
          <EmojiPicker
            sets={customSets}
            value={null}
            onItemSelect={(item) => setComposerText((prev) => `${prev}${item.value}`)}
            recentStorageKey={null}
            skinToneStorageKey={null}
          >
            <EmojiPickerTrigger asChild>
              <Button type="button" variant="outline" size="icon" aria-label="Insert symbol">
                <Icon name="smile" />
              </Button>
            </EmojiPickerTrigger>
            <EmojiPickerContent returnFocus={composerRef} aria-label="Insert symbol popover" />
          </EmojiPicker>
        </Cluster>

        <div data-testid="overflow-box" className="overflow-hidden rounded-md border border-line bg-raised p-3">
          <EmojiPicker
            aria-label="Clipped host picker"
            value={clippedVal}
            onValueChange={(next) => setClippedVal(next)}
            recentStorageKey={null}
            skinToneStorageKey={null}
          />
        </div>

        <EmojiPicker
          aria-label="Async retry picker"
          loadData={loadAsyncData}
          recentStorageKey={null}
          skinToneStorageKey={null}
        />

        <EmojiPicker
          aria-label="Custom semantic search picker"
          mode="both"
          searchAllSets
          search={customSemanticSearch}
          value={customSearchVal}
          onValueChange={(next) => setCustomSearchVal(next)}
          recentStorageKey={null}
          skinToneStorageKey={null}
        />

        <Button type="button" variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
          Open dialog with picker
        </Button>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen} title="Dialog picker test">
          <EmojiPicker
            aria-label="Dialog emoji picker"
            value={dialogVal}
            onValueChange={(next) => setDialogVal(next)}
            recentStorageKey={null}
            skinToneStorageKey={null}
          />
        </Dialog>

        <Cluster gap="xs" align="center">
          <Text variant="note">Rendered mark preview:</Text>
          <EmojiPickerValue value={mark} color={markColor} />
        </Cluster>
      </Column>
    </Column>
    </EmojiProvider>
  )
}
