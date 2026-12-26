// One reading on a Card. The host owns the data and its timestamp, even when a refresh fails.
import * as React from 'react'
import { Icon } from '../icons'
import { Button } from '../primitives/button'
import { Card } from '../primitives/card'
import { Loading, Skeleton } from '../primitives/skeleton'
import { useLocale, useWords } from '../words'
import { Note } from './note'

export type SnapshotCardProps = {
  title: string
  /** When the displayed values were read, in epoch milliseconds. */
  readAt?: number
  /** Fetch fresh values. Return the promise to guard repeated presses. */
  onRefresh?: () => void | Promise<void>
  /** A refresh started outside the card, for example after a change of dates. */
  refreshing?: boolean
  /** The first read, before there are values to show. */
  loading?: boolean
  /** Which values could not be obtained. */
  missing?: string
  /** The most recent read failed. The previous children and time remain. */
  error?: string
  actions?: React.ReactNode
  children?: React.ReactNode
}

function ReadingTime({ at }: { at: number }) {
  const locale = useLocale()
  const words = useWords().snapshot
  const [now, setNow] = React.useState(() => new Date())
  React.useEffect(() => {
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const timer = setTimeout(() => setNow(new Date()), Math.max(0, midnight.getTime() - Date.now()))
    return () => clearTimeout(timer)
  }, [now])
  const date = new Date(at)
  if (Number.isNaN(date.getTime())) return null
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1)
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  const day = date.toDateString()
  const label = day === now.toDateString() ? words.read(time)
    : day === yesterday.toDateString() ? words.yesterday(time)
    : words.dated(date.toLocaleDateString(locale, { dateStyle: 'medium' }), time)
  return <time dateTime={date.toISOString()}>{label}</time>
}

/** Keep the last reading visible while asking for another. Use loading only before the first result. */
export function SnapshotCard({ title, readAt, onRefresh, loading, refreshing, missing, error, actions, children }: SnapshotCardProps) {
  const words = useWords().snapshot
  const [pending, setPending] = React.useState(false)
  const [failed, setFailed] = React.useState(false)
  const locked = React.useRef(false)
  const first = loading && readAt === undefined
  const busy = refreshing || pending
  async function refresh() {
    if (!onRefresh || busy || first || locked.current) return
    locked.current = true
    setPending(true)
    setFailed(false)
    try {
      await onRefresh()
    } catch {
      setFailed(true)
    } finally {
      locked.current = false
      setPending(false)
    }
  }
  React.useEffect(() => setFailed(false), [readAt, refreshing])
  const problem = error || (failed && words.failed)
  return (
    <Card title={title} as="section" aria-label={title} data-snapshot=""
      description={readAt !== undefined ? <ReadingTime at={readAt} /> : undefined}
      end={onRefresh && <Button variant="ghost" size="icon-sm" aria-label={words.refresh(title)}
        disabled={first} loading={busy} onClick={refresh}><Icon name="refresh" /></Button>}>
      <div role="status" className={busy && !first ? 'text-xs text-ink-soft' : 'sr-only'}>{busy && !first ? words.refreshing : ''}</div>
      {first ? <Loading label={words.loading(title)}>
        <Skeleton height={20} width="65%" />
        <Skeleton height={20} />
      </Loading> : children}
      {missing && <Note tone="warning" title={missing} announce={false} />}
      {problem && <Note tone="error" title={problem} />}
      {!first && actions}
    </Card>
  )
}
