// Review a set of unified patches, keeping the file list, line totals and review progress together.
import { memo, useId, useMemo, useState } from 'react'
import { CodeLines } from '../components/CodeBox'
import { CopyButton } from '../components/copy-button'
import { DISCLOSURE_ROW, DISCLOSURE_SLOT } from '../components/disclosure'
import { Icon } from '../icons'
import { highlightDiffLines, normalizeCode } from '../internal/code-highlight'
import { useMotionState } from '../internal/motion'
import { useReveal } from '../internal/reveal'
import { FOCUS_RING_INSET } from '../lib/focus'
import { cn } from '../lib/utils'
import { Button } from '../primitives/button'
import { Checkbox } from '../primitives/checkbox'
import { DEFAULT_WORDS, useWords } from '../words'
import { sameItems, useDocumentSnapshot, useReviewState } from './document-state'

export type FileChange = {
  /** Unique path within the change set. */
  readonly path: string
  /** Unified diff for this file, including hunk headers. Empty for metadata-only changes. */
  readonly patch: string
  /** Defaults to modified. */
  readonly status?: 'added' | 'modified' | 'deleted' | 'renamed'
}

export type FileChangesReviewProps = {
  readonly files: readonly FileChange[]
  /** New revision or changed input resets uncontrolled review marks. */
  readonly revision?: string | number
  /** Reviewed file paths, when the host saves progress. */
  readonly reviewed?: readonly string[]
  readonly onReviewedChange?: (paths: string[]) => void
  readonly animated?: boolean
}

type Diff = ReturnType<typeof highlightDiffLines>

const PatchLines = memo(CodeLines)

function Totals({ added, removed }: Pick<Diff, 'added' | 'removed'>) {
  return (
    <bdi dir="ltr" className="inline-flex gap-2 font-mono text-xs font-medium tabular-nums">
      <span className="text-success">+{added}</span>
      <span className="text-destructive">−{removed}</span>
    </bdi>
  )
}

function ChangedFile({ file, diff, first, checked, onCheck, wrap, animated }: {
  file: FileChange
  diff: Diff
  first: boolean
  checked: boolean
  onCheck: (value: boolean) => void
  wrap: boolean
  animated?: boolean
}) {
  const code = useWords().code
  const fallback = DEFAULT_WORDS.code
  const [open, setOpen] = useState(first)
  const panel = useId()
  const { motion, allowed } = useMotionState(animated)
  const reveal = useReveal(open)
  const arrow = <Icon name="chevron" className="size-3.5" />
  return (
    <li className="min-w-0 rounded-md border border-line">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-1">
        <button type="button" aria-controls={panel} aria-expanded={open}
          className={cn(DISCLOSURE_ROW, 'min-w-0 flex-auto basis-48 rounded-sm hover:bg-ink/6 active:bg-ink/8', FOCUS_RING_INSET)}
          onClick={event => {
            if (event.detail > 0) reveal.pressed()
            setOpen(!open)
          }}>
          <span className={DISCLOSURE_SLOT}>
            {motion ? <motion.Turn key={reveal.changes} open={open}>{arrow}</motion.Turn>
              : <span className={cn('inline-flex', open ? 'rotate-90' : 'rtl:-scale-x-100')}>{arrow}</span>}
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-1 wrap-anywhere">
            <bdi dir="ltr" className="font-mono text-xs text-ink">{file.path}</bdi>
            <span className="text-xs font-normal text-ink-mute">{(code.fileStatus ?? fallback.fileStatus!)(file.status ?? 'modified')}</span>
            <Totals added={diff.added} removed={diff.removed} />
          </span>
        </button>
        <div className="ms-auto flex min-w-0 items-center gap-3">
          <Checkbox checked={checked} onCheckedChange={v => onCheck(v === true)} animated={animated}
            label={<span className="text-xs text-ink-soft wrap-anywhere">{code.reviewed ?? fallback.reviewed}<span className="sr-only"> {file.path}</span></span>} />
          {file.patch && <CopyButton value={file.patch} label={(code.copyPatch ?? fallback.copyPatch!)(file.path)} size="icon-xs" animated={animated} />}
        </div>
      </div>
      <div id={panel} hidden={!open} inert={!open} {...(allowed && reveal.attrs)} className="border-t border-line">
        {(open || (allowed && reveal.byPress)) && (file.patch ? (
          <pre dir="ltr" tabIndex={0} aria-label={file.path}
            className={cn('m-0 overflow-x-auto overscroll-x-contain rounded-b-md bg-paper-2 font-mono text-xs leading-5 text-ink', FOCUS_RING_INSET)}>
            <code data-selectable="" className={cn('block py-2', wrap ? 'w-full min-w-0' : 'w-max min-w-full')}>
              <PatchLines lines={diff.lines} diffMarks={diff.marks} diffNumbers={diff} wrapped={wrap}
                addedWord={code.addedLine ?? fallback.addedLine!} removedWord={code.removedLine ?? fallback.removedLine!} />
            </code>
          </pre>
        ) : <p className="px-3 py-2 text-sm text-ink-soft">{code.noPatch ?? fallback.noPatch}</p>)}
      </div>
    </li>
  )
}

export function FileChangesReview({ files, revision, reviewed, onReviewedChange, animated }: FileChangesReviewProps) {
  const code = useWords().code
  const fallback = DEFAULT_WORDS.code
  const [wrap, setWrap] = useState(true)
  const snapshot = useDocumentSnapshot({ files, revision }, (a, b) => Object.is(a.revision, b.revision)
    && sameItems(a.files, b.files, (x, y) => x.path === y.path && x.patch === y.patch && x.status === y.status))
  const [paths, setPaths] = useReviewState<readonly string[]>(snapshot, () => [], reviewed)
  const summary = useMemo(() => {
    const names = new Set<string>()
    let added = 0
    let removed = 0
    const changes = []
    for (const file of snapshot.files) {
      if (!file.path.trim() || names.has(file.path)) return null
      names.add(file.path)
      const diff = highlightDiffLines(normalizeCode(file.patch))
      added += diff.added
      removed += diff.removed
      changes.push({ file, diff })
    }
    return { changes, added, removed }
  }, [snapshot.files])
  if (!summary) return <p role="alert" className="text-sm text-destructive">{code.invalidPaths ?? fallback.invalidPaths}</p>
  if (!files.length) return <p role="status" className="text-sm text-ink-soft">{code.noChanges ?? fallback.noChanges}</p>
  const { changes, added, removed } = summary
  const done = new Set(paths)
  const current = files.filter(file => done.has(file.path)).map(file => file.path)
  function mark(path: string, checked: boolean) {
    const next = checked ? [...current, path] : current.filter(p => p !== path)
    setPaths(next)
    onReviewedChange?.(next)
  }
  return (
    <div data-slot="file-changes-review" className="flex min-w-0 flex-col gap-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium">{(code.changedFiles ?? fallback.changedFiles!)(files.length)}</span>
        <Totals added={added} removed={removed} />
        <span role="status" className="text-xs text-ink-soft tabular-nums">{code.reviewed ?? fallback.reviewed} <bdi dir="ltr">{current.length} / {files.length}</bdi></span>
        <Button className="ms-auto" size="xs" variant="ghost" aria-pressed={wrap} onClick={() => setWrap(!wrap)} animated={animated}>
          {code.wrap ?? fallback.wrap}
        </Button>
      </div>
      <ol className="flex min-w-0 flex-col gap-2">
        {changes.map(({ file, diff }, i) => <ChangedFile key={file.path} file={file} diff={diff} first={i === 0} checked={done.has(file.path)}
          onCheck={checked => mark(file.path, checked)} wrap={wrap} animated={animated} />)}
      </ol>
    </div>
  )
}
