// Local interactions for search scenarios 021–030.
import { useState, useEffect } from 'react'
import { Text, Split, Separator, Skeleton } from '../../src/primitives'
import { act, alt, destructive, choose, field, check, toggle, note, status, facts, reorder } from './controls'

export function Case021() {
  const [query, set] = useState('Fjord')
  const [filter, toggleFilter] = useState(true)
  const results = ['Fjord walk', 'Fjord ferry', 'North trail'].filter(
    (s, i) => (!filter || i === 2) && s.toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <>
      {field('Search trips', query, set)}
      {toggle('Inland only', filter, toggleFilter)}
      {status(results.join(' · ') || 'No matching trips')}
      {!results.length && filter && act('Remove inland filter', () => toggleFilter(false))}
    </>
  )
}

export function Case022() {
  const [list, change] = useState('Today')
  const [ready, set] = useState(false)
  return (
    <>
      {choose('Task list', ['Today', 'Tomorrow'], list, change)}
      {note(list === 'Today' ? 'Call the venue' : 'Send tickets')}
      <Separator />
      {ready ? (
        status('Weather updated · 16°C')
      ) : (
        <>
          {status('Weather failed to load')}
          {act('Retry weather only', () => set(true))}
        </>
      )}
    </>
  )
}

export function Case023() {
  const [loaded, set] = useState(false)
  const [unit, change] = useState(false)
  useEffect(() => {
    if (loaded) return
    const timer = setTimeout(() => set(true), 3500)
    return () => clearTimeout(timer)
  }, [loaded])
  return (
    <>
      {toggle('Fahrenheit', unit, change)}
      {['Rome', 'Milan', 'Turin'].map((city, i) => (
        <Split key={city}>
          <Text>{city}</Text>
          <div className="flex h-8 items-center">
            {loaded ? (
              <Text numeric>{unit ? Math.round((20 - i) * 1.8 + 32) + '°F' : 20 - i + '°C'}</Text>
            ) : (
              <Skeleton width={54} height={16} />
            )}
          </div>
        </Split>
      ))}
      {status(loaded ? 'Latest readings' : 'Loading readings…')}
      {act(loaded ? 'Refresh readings' : 'Show values now', () => set(!loaded))}
    </>
  )
}

export function Case024() {
  const [short, set] = useState(false)
  const [sort, order] = useState('Shortest first')
  const all = [8, 17, 25, 40]
  const preview = all.filter((n) => !short || n <= 20).sort((a, b) => (sort === 'Shortest first' ? a - b : b - a))
  const [shown, apply] = useState(all)
  return (
    <>
      {check('Up to 20 minutes', short, set)}
      {choose('Order', ['Shortest first', 'Longest first'], sort, order)}
      {act('Show ' + preview.length + ' trips', () => apply(preview))}
      {status('Applied · ' + shown.join(' / ') + ' min')}
    </>
  )
}

export function Case025() {
  const [query, set] = useState('North')
  const [result, open] = useState('')
  return (
    <>
      {field('Search notes and actions', query, (v) => {
        set(v)
        open('')
      })}
      {'north route'.includes(query.toLowerCase()) && alt('Open · North route', () => open('Existing note · Ferry at noon'))}
      {act('Create note · ' + query, () => open('New blank note · ' + query), !query.trim())}
      {status(result || 'Choose an action or an existing note.')}
    </>
  )
}

export function Case026() {
  const [recent, save] = useState(['Lakes', 'Museums', 'Ferries'])
  const [q, set] = useState('')
  return (
    <>
      {field('Find places', q, set)}
      {q && status('Suggestions · ' + q + ' nearby · ' + q + ' open now')}
      {recent.map((item) => (
        <Split key={item}>
          {alt('Search ' + item, () => set(item))}
          {alt('Forget ' + item, () => save(recent.filter((i) => i !== item)))}
        </Split>
      ))}
    </>
  )
}

export function Case027() {
  const initial = ['Calendar', 'Messages', 'Files']
  const [items, update] = useState(initial)
  return (
    <>
      {reorder(items, update)}
      {status('First widget · ' + items[0])}
      {alt('Restore default layout', () => update(initial))}
    </>
  )
}

export function Case028() {
  const [period, set] = useState('Last hour')
  const [entries, save] = useState(['10 min · Park', '35 min · Bus', '8 hours · Train', '3 days · Lake'])
  const [previous, remember] = useState<string[]>()
  const matches = entries.filter((n) => period === 'All time' || n.includes('min') || (period === 'Today' && n.includes('hours')))
  return (
    <>
      {choose('Period', ['Last hour', 'Today', 'All time'], period, set)}
      {note(entries.join(' / ') || 'History is empty')}
      {status(matches.length + ' entries selected')}
      {destructive(
        'Clear selected history',
        () => {
          remember(entries)
          save(entries.filter((n) => !matches.includes(n)))
        },
        !matches.length,
      )}
      {previous &&
        alt('Undo clearing history', () => {
          save(previous)
          remember(undefined)
        })}
    </>
  )
}

export function Case029() {
  const [removed, set] = useState(false)
  return (
    <>
      {note('Saved works')}
      {(removed ? ['Lilies', 'Tree'] : ['Lilies', 'Blue room', 'Tree']).map((s, i) => (
        <Text key={s}>
          {i + 1}. {s}
        </Text>
      ))}
      {removed ? (
        <>
          {status('Blue room removed')}
          {alt('Undo removal', () => set(false))}
        </>
      ) : (
        act('Remove Blue room', () => set(true))
      )}
    </>
  )
}

export function Case030() {
  const [folder, set] = useState('Library')
  const [target, pick] = useState('Reading')
  const [conflict, ask] = useState(false)
  return (
    <>
      {facts({ Bookmark: 'The Odyssey', Folder: folder })}
      {choose('Move to', ['Reading', 'Classics'], target, (v) => {
        pick(v)
        ask(false)
      })}
      {conflict ? (
        <>
          {status('Reading already contains this bookmark.')}
          {act('Keep one copy', () => {
            set(target)
            ask(false)
          })}
          {alt('Cancel move', () => ask(false))}
        </>
      ) : (
        act('Move bookmark', () => (target === 'Reading' ? ask(true) : set(target)), target === folder)
      )}
    </>
  )
}
