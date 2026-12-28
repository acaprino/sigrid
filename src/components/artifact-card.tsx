// Compact summary card for a generated or attached artifact (document, code, table, diagram, HTML preview or file)
// with its semantic kind icon, optional version and metadata, explicit non-looping status `Badge`, and non-primary
// actions (`outline` Open, `ghost` Download with async lock, and optional `CopyButton`, obeying R3). Renders on one
// raised surface (`bg-raised shadow-xs`, R4) by default, or flat (`variant="plain"`) when nested inside a `Card`.
// While `status="drafting"`, Download is disabled and Open remains available when supplied; no spinners or looping
// animations are ever rendered.
import * as React from 'react'
import { Icon, type IconName } from '../icons'
import { cn } from '../lib/utils'
import { Badge, type BadgeTone } from '../primitives/badge'
import { Button } from '../primitives/button'
import { Text } from '../primitives/layout'
import { useWords } from '../words'
import { CopyButton } from './copy-button'
import { Note } from './note'

/** Content category represented by an `ArtifactCard`. */
export type ArtifactKind = 'document' | 'code' | 'table' | 'diagram' | 'html' | 'file'

/** Lifecycle status displayed as an explicit still `Badge` on `ArtifactCard`. */
export type ArtifactStatus = 'drafting' | 'ready' | 'updated' | 'error'

export type ArtifactCardProps = {
  /** Artifact title or file name. */
  readonly title: string
  /** Semantic artifact kind, choosing both the leading icon and localized kind label. Defaults to `'document'`. */
  readonly kind?: ArtifactKind | undefined
  /** Optional short summary of the artifact's contents or recent change. */
  readonly summary?: string | undefined
  /** Optional version label (e.g. `v2`, `rev 3`), shown in tabular figures. */
  readonly version?: string | undefined
  /** Optional secondary metadata (e.g. size, row count or language), shown in tabular figures. */
  readonly meta?: string | undefined
  /** Lifecycle status shown as an explicit toned `Badge` (never a spinner). Defaults to `'ready'`. */
  readonly status?: ArtifactStatus | undefined
  /** Opens the artifact in a viewer, pane or sheet. Remains active while `status="drafting"`. */
  readonly onOpen?: (() => void) | undefined
  /** Override for the Open button label. */
  readonly openLabel?: string | undefined
  /** Downloads or exports the artifact. Disabled while `status="drafting"`; locks duplicate clicks while pending. */
  readonly onDownload?: (() => void | Promise<void>) | undefined
  /** Override for the Download button label. */
  readonly downloadLabel?: string | undefined
  /** Plain text copied to the clipboard via `CopyButton` when supplied. */
  readonly copyText?: string | undefined
  /** `'raised'` (default): standalone card surface. `'plain'`: omits card surface when nested inside a `Card` (R4). */
  readonly variant?: 'raised' | 'plain' | undefined
  /** Motion override forwarded to child controls. Absent: follows `MotionProvider`. */
  readonly animated?: boolean | undefined
  readonly className?: string | undefined
}

const KIND_ICON: Readonly<Record<ArtifactKind, IconName>> = {
  document: 'fileText',
  code: 'code',
  table: 'data',
  diagram: 'graph',
  html: 'globe',
  file: 'file',
}

const STATUS_TONE: Readonly<Record<ArtifactStatus, BadgeTone>> = {
  drafting: 'info',
  ready: 'success',
  updated: 'spot',
  error: 'danger',
}

/** Card representing a generated or downloadable artifact with explicit status and calm secondary actions. */
export function ArtifactCard({
  title,
  kind = 'document',
  summary,
  version,
  meta,
  status = 'ready',
  onOpen,
  openLabel,
  onDownload,
  downloadLabel,
  copyText,
  variant = 'raised',
  animated,
  className,
}: ArtifactCardProps): React.ReactElement {
  const words = useWords().artifactCard
  const titleId = React.useId()
  const [downloading, setDownloading] = React.useState(false)
  const [downloadError, setDownloadError] = React.useState<string | null>(null)
  const downloadLock = React.useRef(false)
  const mounted = React.useRef(true)

  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])

  const resolvedKind: ArtifactKind = Object.prototype.hasOwnProperty.call(KIND_ICON, kind) ? kind : 'document'
  const resolvedStatus: ArtifactStatus = Object.prototype.hasOwnProperty.call(STATUS_TONE, status) ? status : 'ready'
  const isDrafting = resolvedStatus === 'drafting'

  React.useEffect(() => {
    setDownloadError(null)
  }, [title, resolvedStatus])

  const handleDownload = () => {
    if (!onDownload || isDrafting || downloadLock.current) return
    setDownloadError(null)
    let result: void | Promise<void>
    try {
      result = onDownload()
    } catch {
      setDownloadError(words.downloadFailed)
      return
    }
    if (result && typeof result === 'object' && typeof (result as PromiseLike<void>).then === 'function') {
      downloadLock.current = true
      setDownloading(true)
      Promise.resolve(result).then(
        () => {
          downloadLock.current = false
          if (mounted.current) setDownloading(false)
        },
        () => {
          downloadLock.current = false
          if (mounted.current) {
            setDownloading(false)
            setDownloadError(words.downloadFailed)
          }
        },
      )
    }
  }

  const metaParts: readonly { readonly text: string; readonly numeric: boolean }[] = [
    { text: words.kinds[resolvedKind], numeric: false },
    ...(version && version.trim() !== '' ? [{ text: version, numeric: true }] : []),
    ...(meta && meta.trim() !== '' ? [{ text: meta, numeric: true }] : []),
  ]
  const hasActions = onOpen !== undefined || onDownload !== undefined || copyText !== undefined

  return (
    <article
      aria-labelledby={titleId}
      data-slot="artifact-card"
      data-kind={resolvedKind}
      data-status={resolvedStatus}
      data-variant={variant}
      className={cn(
        'flex w-full min-w-0 flex-col gap-3 text-sm text-ink wrap-anywhere',
        variant === 'raised' && 'rounded-lg bg-raised p-4 shadow-xs',
        className,
      )}
    >
      <div data-slot="artifact-card-head" className="flex min-w-0 items-start gap-3">
        <span
          data-slot="artifact-card-icon"
          aria-hidden="true"
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-md bg-ink/6 text-ink-soft"
        >
          <Icon name={KIND_ICON[resolvedKind]} className="size-4" />
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
            <p id={titleId} data-slot="artifact-card-title" dir="auto" className="m-0 min-w-0 text-sm font-medium text-ink wrap-anywhere">
              {title}
            </p>
            <Badge variant="secondary" tone={STATUS_TONE[resolvedStatus]}>
              {words.statuses[resolvedStatus]}
            </Badge>
          </div>

          <p data-slot="artifact-card-meta" className="m-0 flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-mute">
            {metaParts.map((part, index) => (
              <React.Fragment key={index}>
                {index > 0 ? <span aria-hidden="true">·</span> : null}
                <Text as="span" variant="note" numeric={part.numeric} dir="auto">
                  {part.text}
                </Text>
              </React.Fragment>
            ))}
          </p>
        </div>
      </div>

      {summary ? (
        <p data-slot="artifact-card-summary" className="m-0 text-sm">
          <Text as="span" variant="soft" dir="auto">
            {summary}
          </Text>
        </p>
      ) : null}

      {downloadError ? <Note tone="error" title={downloadError} /> : null}

      {hasActions ? (
        <div data-slot="artifact-card-actions" className="flex flex-wrap items-center gap-2">
          {onOpen !== undefined ? (
            <Button variant="outline" size="sm" animated={animated} onClick={onOpen}>
              {openLabel ?? words.open}
            </Button>
          ) : null}
          {onDownload !== undefined ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<Icon name="download" />}
              disabled={isDrafting}
              loading={downloading}
              animated={animated}
              onClick={handleDownload}
            >
              {downloadLabel ?? words.download}
            </Button>
          ) : null}
          {copyText !== undefined ? (
            <CopyButton value={copyText} animated={animated} />
          ) : null}
        </div>
      ) : null}
    </article>
  )
}
