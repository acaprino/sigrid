// Resolve the selected family and style only when its preview is mounted.
import { Suspense, use, useState, type ReactNode } from 'react'
import { DREAMDIVER_ICONS, IconProvider, type IconPack, type IconPackId } from '../src/index'
import { Button, Column, Select, Text } from '../src/primitives'
import { ICON_PACK_IMPORTS, iconImport, iconVariant } from './icon-pack-imports'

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

type PreviewProps = { id: IconPackId; variant?: string; decorative?: boolean; children: ReactNode }

function LoadedIcons({ id, variant, children, decorative }: PreviewProps) {
  const [, retry] = useState(0)
  const pack = id === 'dreamdiver' ? DREAMDIVER_ICONS : use(loadIcons(id, variant))
  if (!pack && decorative) return null
  if (!pack) return (
    <Button variant="outline" onAction={() => {
      requests.delete(iconImport(id, variant).entry)
      retry(n => n + 1)
    }}>Retry loading {ICON_PACK_IMPORTS[id].label} icons</Button>
  )
  return <IconProvider pack={pack}>{children}</IconProvider>
}

export function PreviewIcons(props: PreviewProps) {
  return <Suspense fallback={null}><LoadedIcons {...props} /></Suspense>
}

const options = (values: readonly string[]) => values.map(value => ({
  description: value === 'filled' ? 'Icons without a filled version keep their usual shape.' : undefined,
  value, label: value === 'two-tone' ? 'Two-tone' : value.charAt(0).toUpperCase() + value.slice(1),
}))

export function IconStyleFields({ id, variant, onChange }: {
  id: IconPackId
  variant: string
  onChange: (variant: string) => void
}) {
  const { variants, corners } = ICON_PACK_IMPORTS[id]
  if (!variants.length) return null
  const prefix = corners.find(c => variant.startsWith(c + '-'))
  const corner = prefix ?? corners[0]
  const style = (prefix ? variant.slice(prefix.length + 1) : variant) || variants[0]!
  return (
    <>
      <Column gap="xs">
        <Text variant="note">Icon style</Text>
        <Select size="sm" aria-label="Icon style" options={options(variants)} value={style}
          onValueChange={next => onChange(iconVariant(id, next, corner))} />
      </Column>
      {corner && (
        <Column gap="xs">
          <Text variant="note">Icon corners</Text>
          <Select size="sm" aria-label="Icon corners" options={options(corners)} value={corner}
            onValueChange={next => onChange(iconVariant(id, style, next))} />
        </Column>
      )}
    </>
  )
}
