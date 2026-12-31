// Resolve the selected family, native variant and live rendering parameters only when its preview is mounted.
import { Suspense, use, useState, type ReactNode } from 'react'
import {
  DREAMDIVER_ICONS,
  ICON_SECONDARY_TONES,
  ICON_STROKE_CAPS,
  ICON_STROKE_JOINS,
  ICON_STROKE_LIMITS,
  ICON_STROKE_PRESETS,
  IconProvider,
  isIconSecondaryTone,
  isIconStrokeCap,
  isIconStrokeJoin,
  readIconSettings,
  type IconPack,
  type IconPackId,
  type IconSettings,
} from '../src/index'
import { Button, Cluster, Column, Select, Text, ToggleGroup, ToggleGroupItem } from '../src/primitives'
import { Disclosure } from '../src/components'
import {
  ICON_PACK_IMPORTS,
  effectiveIconSettings,
  iconImport,
  iconPackCapabilities,
  iconVariant,
} from './icon-pack-imports'

const requests = new Map<string, Promise<IconPack | null>>()

export function loadIcons(id: IconPackId, style?: string): Promise<IconPack | null> {
  const { entry, symbol, variant } = iconImport(id, style)
  if (id === 'dreamdiver') return Promise.resolve(DREAMDIVER_ICONS)
  let request = requests.get(entry)
  if (!request) {
    const file = variant ? import(`../src/icon-variants/${id + '-' + variant}.ts`) : import(`../src/icons-${id}.ts`)
    request = file.then((module: Record<string, IconPack>) => module[symbol] ?? null).catch(() => null)
    requests.set(entry, request)
  }
  return request
}

type PreviewProps = {
  id: IconPackId
  variant?: string
  settings?: IconSettings | undefined
  decorative?: boolean
  children: ReactNode
}

function LoadedIcons({ id, variant, settings, children, decorative }: PreviewProps) {
  const [, retry] = useState(0)
  const pack = id === 'dreamdiver' ? DREAMDIVER_ICONS : use(loadIcons(id, variant))
  if (!pack && decorative) return null
  if (!pack) return (
    <Button variant="outline" onAction={() => {
      requests.delete(iconImport(id, variant).entry)
      retry(n => n + 1)
    }}>Retry loading {ICON_PACK_IMPORTS[id].label} icons</Button>
  )
  const activeSettings = effectiveIconSettings(id, variant, settings)
  return (
    <IconProvider
      pack={pack}
      strokeWidth={activeSettings?.strokeWidth}
      cap={activeSettings?.cap}
      join={activeSettings?.join}
      secondaryOpacity={activeSettings?.secondaryOpacity}
      secondaryTone={activeSettings?.secondaryTone}
    >
      {children}
    </IconProvider>
  )
}

export function PreviewIcons(props: PreviewProps) {
  return <Suspense fallback={null}><LoadedIcons {...props} /></Suspense>
}

const variantOptions = (values: readonly string[]) => values.map(value => ({
  description: value === 'filled' ? 'Icons without a filled version keep their usual shape.'
    : value === 'bold' ? 'Heavier solid contour drawing.'
      : undefined,
  value,
  label: value === 'two-tone' ? 'Two-tone' : value.charAt(0).toUpperCase() + value.slice(1),
}))

// The first is the pack itself: each glyph takes the drawing and the stroke made for the size it is drawn at.
const gridOptions = (values: readonly string[]) => values.map((value, index) => ({
  value,
  label: index === 0 ? 'Each size' : `${value} px`,
  description: index === 0 ? 'The drawing made for each size' : `The ${value}px drawing at every size`,
}))

const STROKE_OPTIONS = ICON_STROKE_PRESETS.map(value => ({
  value: String(value),
  label: `${value} px`,
  description: value === ICON_STROKE_LIMITS.default ? 'Toolkit default (scales optically)' : undefined,
}))
// A set with a stroke fitted to each of its drawings keeps it until a person chooses another.
const FITTED_STROKE_OPTIONS = STROKE_OPTIONS.map(option => (option.value === String(ICON_STROKE_LIMITS.default)
  ? { ...option, label: 'Fitted', description: 'The stroke the set fitted to each size' }
  : option))

const CAP_OPTIONS = [
  { value: 'pack', label: 'Pack default' },
  ...ICON_STROKE_CAPS.map(value => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) })),
]

const JOIN_OPTIONS = [
  { value: 'pack', label: 'Pack default' },
  ...ICON_STROKE_JOINS.map(value => ({ value, label: value.charAt(0).toUpperCase() + value.slice(1) })),
]

const SECONDARY_OPACITY_OPTIONS = [
  { value: 'pack', label: 'Pack default' },
  ...[0.15, 0.2, 0.3, 0.4, 0.5, 0.6, 0.75].map(value => ({
    value: String(value),
    label: `${Math.round(value * 100)}%`,
  })),
]

const SECONDARY_TONE_LABELS: Readonly<Record<(typeof ICON_SECONDARY_TONES)[number], string>> = {
  current: 'Monochrome',
  accent: 'Brand accent',
  spot: 'Spot accent',
  muted: 'Muted ink',
}

const SECONDARY_TONE_OPTIONS = ICON_SECONDARY_TONES.map(value => ({
  value,
  label: SECONDARY_TONE_LABELS[value],
}))

export function IconStyleFields({
  id,
  variant,
  onChange,
  settings,
  onSettingsChange,
}: {
  id: IconPackId
  variant: string
  onChange: (variant: string) => void
  settings?: IconSettings | undefined
  onSettingsChange?: ((settings: IconSettings | undefined) => void) | undefined
}) {
  const { variants, corners } = ICON_PACK_IMPORTS[id]
  const { style, corner, grid, hasStroke, hasSecondary, grids } = iconPackCapabilities(id, variant)
  const canEditSettings = typeof onSettingsChange === 'function'
  const fineCount =
    (hasStroke && settings?.cap ? 1 : 0) +
    (hasStroke && settings?.join ? 1 : 0) +
    (hasSecondary && settings?.secondaryTone && settings.secondaryTone !== 'current' ? 1 : 0) +
    (hasSecondary && settings?.secondaryOpacity != null ? 1 : 0)
  const [fineOpen, setFineOpen] = useState(() => fineCount > 0)

  if (!variants.length && !corners.length && (!canEditSettings || (!hasStroke && !hasSecondary))) return null

  const patch = (next: Partial<IconSettings>) => {
    onSettingsChange?.(readIconSettings({ ...settings, ...next }))
  }

  return (
    <>
      {variants.length > 0 && (
        <Column gap="xs">
          <Text variant="note">Icon style</Text>
          <Select
            size="sm"
            aria-label="Icon style"
            options={variantOptions(variants)}
            value={style}
            onValueChange={next => onChange(iconVariant(id, next, corner, grid))}
          />
        </Column>
      )}
      {corners.length > 0 && (
        <Column gap="xs">
          <Text variant="note">Icon corners</Text>
          <ToggleGroup
            aria-label="Icon corners"
            value={corner}
            onValueChange={next => next && onChange(iconVariant(id, style, next, grid))}
          >
            {variantOptions(corners).map(option => (
              <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Column>
      )}
      {grids.length > 0 && (
        <Column gap="xs">
          <Text variant="note">Drawing</Text>
          <ToggleGroup
            aria-label="Drawing"
            value={grid}
            onValueChange={next => next && onChange(iconVariant(id, style, corner, next))}
          >
            {gridOptions(grids).map(option => (
              <ToggleGroupItem key={option.value} value={option.value}>{option.label}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Column>
      )}
      {canEditSettings && hasStroke && (
        <Column gap="xs">
          <Text variant="note">Stroke weight</Text>
          <Select
            size="sm"
            aria-label="Stroke weight"
            options={ICON_PACK_IMPORTS[id].sizes ? FITTED_STROKE_OPTIONS : STROKE_OPTIONS}
            value={String(settings?.strokeWidth ?? ICON_STROKE_LIMITS.default)}
            onValueChange={next => {
              const parsed = Number(next)
              patch({ strokeWidth: parsed === ICON_STROKE_LIMITS.default ? undefined : parsed })
            }}
          />
        </Column>
      )}
      {canEditSettings && (hasStroke || hasSecondary) && (
        <div className="col-span-full w-full basis-full">
          <Disclosure
            label="Fine-tune stroke & layers"
            summary={fineCount > 0 ? `${fineCount} set` : undefined}
            open={fineOpen || fineCount > 0}
            onOpenChange={setFineOpen}
          >
            <Cluster gap="md" wrap align="end">
              {hasStroke && (
                <>
                  <Column gap="xs">
                    <Text variant="note">Terminals</Text>
                    <Select
                      size="sm"
                      aria-label="Terminals"
                      options={CAP_OPTIONS}
                      value={settings?.cap ?? 'pack'}
                      onValueChange={next => patch({ cap: isIconStrokeCap(next) ? next : undefined })}
                    />
                  </Column>
                  <Column gap="xs">
                    <Text variant="note">Corner joins</Text>
                    <Select
                      size="sm"
                      aria-label="Corner joins"
                      options={JOIN_OPTIONS}
                      value={settings?.join ?? 'pack'}
                      onValueChange={next => patch({ join: isIconStrokeJoin(next) ? next : undefined })}
                    />
                  </Column>
                </>
              )}
              {hasSecondary && (
                <>
                  <Column gap="xs">
                    <Text variant="note">Secondary tone</Text>
                    <Select
                      size="sm"
                      aria-label="Secondary tone"
                      options={SECONDARY_TONE_OPTIONS}
                      value={settings?.secondaryTone ?? 'current'}
                      onValueChange={next => patch({ secondaryTone: isIconSecondaryTone(next) && next !== 'current' ? next : undefined })}
                    />
                  </Column>
                  <Column gap="xs">
                    <Text variant="note">Secondary opacity</Text>
                    <Select
                      size="sm"
                      aria-label="Secondary opacity"
                      options={SECONDARY_OPACITY_OPTIONS}
                      value={settings?.secondaryOpacity != null ? String(settings.secondaryOpacity) : 'pack'}
                      onValueChange={next => {
                        const parsed = Number(next)
                        patch({ secondaryOpacity: Number.isFinite(parsed) ? parsed : undefined })
                      }}
                    />
                  </Column>
                </>
              )}
            </Cluster>
          </Disclosure>
        </div>
      )}
    </>
  )
}
