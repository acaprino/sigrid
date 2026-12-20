// Compact Sigrid-native gallery thumbnail renderer (zero raw CSS overrides, zero R3/R4 conflicts).
import * as React from 'react'
import { PreviewIcons } from './preview-icons'
import { Badge, Cluster, Column, Dot, Heading, Icon, Picture, Progress, Separator, Split, Text, Sparkline } from '../src/primitives'
import { DescriptionList, Metric, Steps } from '../src/components'
import { CATEGORY_ICONS, STUDY_PHOTO_ALT, THEME_LABELS, photoFor, previewThemeProps, studyPhotos } from './flow-look'
import type { Specimen } from './flow-responses'
import type { FlowStudy, StudyScreen } from './flow-studies'

// PreviewCard makes the preview inert. Reuse the opening state so it stays in sync with the exercise.
const ScenarioPreview = React.lazy(() => import('./scenarios/stage').then(module => ({ default: module.ScenarioPreview })))

function renderSpecimenVisual(flow: FlowStudy, spec: Specimen): React.ReactNode {
  const rows = spec.rows
  switch (spec.kind) {
    case 'photo': {
      const pic = photoFor(rows[0]?.[0])
      return (
        <Column gap="xs">
          <Picture src={pic.src} alt={pic.alt} ratio="wide" />
          <Split>
            <Text variant="strong" truncate>{rows[1]?.[0] ?? spec.title}</Text>
            {rows[1]?.[1] ? <Text variant="caption" truncate>{rows[1][1]}</Text> : null}
          </Split>
        </Column>
      )
    }
    case 'pass': {
      const hero = rows[0] ?? ['', '']
      return (
        <Column gap="sm">
          <Metric label={hero[1] ?? spec.title} value={hero[0]} variant="plain" size="md" />
          <Separator decorative />
          <DescriptionList
            values="end"
            items={rows.slice(1, 3).map(([name, value]) => ({ name, value: value ?? '' }))}
          />
        </Column>
      )
    }
    case 'ledger': {
      const first = rows[0]
      return (
        <Column gap="xs">
          {first ? <Metric label={first[0]} value={first[1] ?? ''} variant="plain" size="md" /> : null}
          <Separator decorative />
          <DescriptionList
            values="end"
            items={rows.slice(1, 3).map(([name, value]) => ({ name, value: value ?? '' }))}
          />
        </Column>
      )
    }
    case 'bars': {
      const nums = rows.map(([, v]) => Number(v) || 0)
      const max = Math.max(...nums, 1)
      return (
        <Column gap="xs">
          <Sparkline values={nums} label={spec.title} area highlightLast height={34} />
          {rows.slice(0, 3).map(([label, amount], i) => (
            <Column key={`${label}-${i}`} gap="xs">
              <Split>
                <Text variant="caption">{label}</Text>
                <Text variant="strong" numeric>{amount}</Text>
              </Split>
              <Progress
                value={Math.round(((Number(amount) || 0) / max) * 100)}
                countdown
                valueText={`${label}: ${amount}`}
                aria-label={label}
                size="sm"
              />
            </Column>
          ))}
        </Column>
      )
    }
    case 'cover': {
      const hero = rows[0]?.[0] ?? spec.title
      const meta = rows[1]?.filter(Boolean).join(' · ')
      return (
        <div className="flex flex-1 flex-col justify-between gap-3 rounded-md border border-line bg-paper-2 p-3">
          <Badge tone="spot">{flow.flowType}</Badge>
          <Column gap="xs">
            <Heading size="small" level={4}>{hero}</Heading>
            {meta ? <Text variant="caption">{meta}</Text> : null}
          </Column>
        </div>
      )
    }
    case 'code':
      return (
        <pre dir="ltr" className="m-0 overflow-hidden rounded-md border border-line bg-paper-2 p-3 font-mono text-xs leading-5 text-ink">
          {rows.slice(0, 4).map(([line]) => line).join('\n')}
        </pre>
      )
    case 'route':
      return (
        <Steps
          aria-label={spec.title}
          orientation="vertical"
          current={Math.min(1, Math.max(0, rows.length - 1))}
          steps={rows.slice(0, 3).map(([label, description]) => ({ label, description }))}
        />
      )
    case 'collection':
      return (
        <div className="grid grid-cols-2 gap-2">
          {rows.slice(0, 4).map(([label, meta], i) => (
            <div
              key={`${label}-${i}`}
              className={`flex min-w-0 flex-col gap-0.5 rounded-md border p-2 ${i === (spec.input.picked ?? 0) ? 'border-accent bg-selected' : 'border-line bg-paper-2'}`}
            >
              <Text variant="strong" truncate>{label}</Text>
              {meta ? <Text variant="caption" truncate>{meta}</Text> : null}
            </div>
          ))}
        </div>
      )
    case 'choice':
    case 'paywall': {
      const picked = spec.input.picked ?? 0
      return (
        <Column gap="xs">
          {rows.slice(0, 3).map(([label, detail], i) => (
            <div
              key={`${label}-${i}`}
              className={`flex items-center justify-between gap-2 rounded-md border px-3 py-2 ${i === picked ? 'border-accent bg-selected' : 'border-line bg-paper'}`}
            >
              <Cluster gap="xs" align="center" wrap={false}>
                <Dot tone={i === picked ? 'accent' : 'neutral'} />
                <Text variant={i === picked ? 'strong' : 'soft'} truncate>{label}</Text>
              </Cluster>
              {detail ? <Text variant="caption" truncate>{detail}</Text> : null}
            </div>
          ))}
        </Column>
      )
    }
    case 'check': {
      const checked = spec.input.checked ?? [0]
      return (
        <Column gap="xs">
          <Progress value={Math.round((checked.length / Math.max(1, rows.length)) * 100)} aria-label={spec.title} size="sm" />
          {rows.slice(0, 3).map(([label], i) => (
            <Cluster key={`${label}-${i}`} gap="xs" align="center" wrap={false}>
              <Icon name={checked.includes(i) ? 'checkCircle' : 'minus'} className={checked.includes(i) ? 'size-3.5 shrink-0 text-accent' : 'size-3.5 shrink-0 text-ink-mute'} />
              <Text variant={checked.includes(i) ? 'strong' : 'soft'} truncate>{label}</Text>
            </Cluster>
          ))}
        </Column>
      )
    }
    case 'permission':
      return (
        <Column gap="xs">
          <div className="flex items-center gap-2 rounded-md border border-line bg-paper-2 px-3 py-2">
            <Icon name="security" className="size-4 shrink-0 text-accent" />
            <Text variant="strong" truncate>{rows[0]?.[0] ?? 'Permission request'}</Text>
          </div>
          {rows.slice(1, 3).map(([label], i) => (
            <Cluster key={`${label}-${i}`} gap="xs" align="center" wrap={false}>
              <Dot tone="spot" />
              <Text variant="caption" truncate>{label}</Text>
            </Cluster>
          ))}
        </Column>
      )
    case 'editor':
      return (
        <Column gap="xs">
          <div className="rounded-md border border-line bg-paper-2 p-3">
            <p className="m-0 line-clamp-3 text-xs leading-5 text-ink-soft">{rows[0]?.[0] ?? ''}</p>
          </div>
          <Split>
            <Text variant="caption">Auto-saved</Text>
            <Badge tone="spot">Draft</Badge>
          </Split>
        </Column>
      )
    case 'reader':
      return (
        <Column gap="xs">
          <Text variant="strong" truncate>{rows[0]?.[0] ?? spec.title}</Text>
          <p className="m-0 line-clamp-3 text-xs leading-5 text-ink-soft">{rows[1]?.[0] ?? ''}</p>
        </Column>
      )
    case 'agenda':
    case 'list':
    default: {
      const picked = spec.input.picked ?? 0
      return (
        <Column gap="xs">
          {rows.slice(0, 3).map(([label, detail], i) => (
            <div
              key={`${label}-${i}`}
              className={`flex items-center justify-between gap-2 rounded-sm px-2 py-2 ${i === picked ? 'bg-selected' : 'border-b border-line'}`}
            >
              <Text variant={i === picked ? 'strong' : 'body'} truncate>{label}</Text>
              {detail ? <Text variant="caption" numeric truncate>{detail}</Text> : null}
            </div>
          ))}
        </Column>
      )
    }
  }
}

function renderGuidedVisual(screen: StudyScreen): React.ReactNode {
  const items = screen.items ?? []
  if (screen.layout === 'player' || screen.layout === 'episodes') {
    return (
      <Column gap="xs">
        <Picture src={studyPhotos.hebrides} alt={STUDY_PHOTO_ALT.hebrides} ratio="wide" />
        <Split>
          <Text variant="strong" truncate>{items[0] ?? screen.title}</Text>
          <Text variant="caption" numeric>12:00 / 24:00</Text>
        </Split>
      </Column>
    )
  }
  if (screen.layout === 'tasks' || screen.layout === 'plans') {
    return (
      <Column gap="xs">
        {items.slice(0, 3).map((item, i) => (
          <Cluster key={`${item}-${i}`} gap="xs" align="center" wrap={false}>
            <Icon name={i === 0 ? 'checkCircle' : 'minus'} className={i === 0 ? 'size-3.5 shrink-0 text-accent' : 'size-3.5 shrink-0 text-ink-mute'} />
            <Text variant="body" truncate>{item}</Text>
          </Cluster>
        ))}
      </Column>
    )
  }
  return (
    <Column gap="xs">
      <p className="m-0 line-clamp-3 text-xs leading-5 text-ink-soft">{screen.detail || screen.title}</p>
      {screen.action ? <Badge variant="secondary">{screen.action}</Badge> : null}
    </Column>
  )
}

export function FlowPreviewThumbnail({
  flow,
  index,
  plate,
}: {
  flow: FlowStudy
  index: number
  plate?: Specimen | undefined
}) {
  const screen = flow.screens[index] ?? flow.screens[0]
  if (!screen) return null

  const spec = plate ?? screen.specimen
  const { style, attrs, iconPack } = previewThemeProps(flow.look)
  const categoryIcon = CATEGORY_ICONS[flow.category ?? ''] ?? 'layers'
  const isDesktop = flow.platform === 'desktop'

  return (
    <PreviewIcons id={iconPack}>
      <div
        {...attrs}
        style={style}
        data-surface-free=""
        data-primary-free=""
        className="flex h-full min-h-60 w-full flex-col gap-3 overflow-hidden rounded-md border border-line bg-paper p-4 text-ink shadow-xs"
      >
        <div className="flex items-center justify-between gap-2 border-b border-line pb-2">
          <div className="flex min-w-0 items-center gap-2">
            <Icon name={categoryIcon} className="size-3.5 shrink-0 text-accent" />
            <Text variant="strong" truncate>{flow.reference}</Text>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Icon name={isDesktop ? 'laptop' : 'device'} className="size-3 text-ink-mute" />
            <Text variant="caption">{THEME_LABELS[flow.look.theme]}</Text>
          </div>
        </div>
        {flow.exercise ? (
          <React.Suspense fallback={renderGuidedVisual(screen)}>
            <ScenarioPreview exercise={flow.exercise} />
          </React.Suspense>
        ) : <>
        <Column gap="xs">
          <Text variant="strong" truncate>{screen.title}</Text>
          {spec?.subtitle ? <Text variant="caption" truncate>{spec.subtitle}</Text> : null}
        </Column>
        <div className="flex min-h-0 flex-1 flex-col justify-between gap-2">
          {spec ? renderSpecimenVisual(flow, spec) : renderGuidedVisual(screen)}
        </div>
        </>}
      </div>
    </PreviewIcons>
  )
}
