// Local interactions for media scenarios 101–110.
import { useState, useEffect, useRef } from 'react'
import { Cluster, Progress, Sparkline } from '../../src/primitives'
import { ImageCompare } from '../../src/components'
import { studyPhotos } from '../flow-look'
import { act, alt, choose, range, note, status, facts, photo, reorder } from './controls'
import { usePlayback } from './sound'

export function Case101() {
  const [space, free] = useState(300)
  const [quality, set] = useState('HD')
  const [done, finish] = useState(false)
  const need = quality === 'HD' ? 620 : 200
  return (
    <>
      {note('Northern Lights · Episode 4')}
      {!done && choose('Quality', ['HD', 'SD'], quality, set)}
      <Progress value={done ? 100 : 43} aria-label="Download" />
      {done ? (
        status('Episode 4 ready offline · ' + quality)
      ) : (
        <>
          {facts({ Available: space + ' MB', Needed: need + ' MB' })}
          {space < need && alt('Free 500 MB', () => free(800))}
          {act('Resume at 43%', () => finish(true), space < need)}
        </>
      )}
    </>
  )
}

export function Case102() {
  const [queue, set] = useState(['Blue hour', 'Still water', 'Morning ferry'])
  const { playing, play, stop, error } = usePlayback()
  return (
    <>
      {note('Current track · North wind')}
      {alt(playing ? 'Pause track' : 'Play track', () =>
        playing ? stop() : play(Array.from({ length: 48 }, (_, i) => [330, 440, 494, 660][i % 4]!)),
      )}
      {status(error || (playing ? 'Playing · North wind' : 'Ready · North wind'))}
      {reorder(queue, set)}
      {note('Next · ' + queue[0])}
    </>
  )
}

export function Case103() {
  const [recording, set] = useState(false)
  const start = useRef(0)
  const [parts, add] = useState<number[]>([])
  const summary = parts.length + (parts.length === 1 ? ' segment' : ' segments')
  const [done, save] = useState(false)
  const { play, playing, stop, error } = usePlayback()
  return (
    <>
      {note('Sample input · Synthesizer · Up to 30 s per take')}
      {!done &&
        act(recording ? 'Pause recording' : parts.length ? 'Resume recording' : 'Start recording', () => {
          stop()
          if (recording) add([...parts, Math.min(120, Math.max(1, Math.round((performance.now() - start.current) / 250)))])
          else start.current = performance.now()
          set(!recording)
        })}
      {status(
        error ||
          (recording ? 'Recording sample…' : done ? 'Draft saved · ' + summary : playing ? 'Playing segment' : 'Paused · ' + summary),
      )}
      {parts.map((beats, i) => (
        <Cluster gap="sm" key={i}>
          {alt(
            'Play segment ' + (i + 1),
            () =>
              play(
                Array.from({ length: beats }, (_, j) => [220, 330, 440, 330][(i + j) % 4]!),
                0.25,
              ),
            recording,
          )}
          {note(beats / 4 + ' s')}
        </Cluster>
      ))}
      {!done && parts.length > 0 && alt('Save draft', () => save(true), recording)}
    </>
  )
}

export function Case104() {
  const [divider, set] = useState(48)
  const [history, save] = useState([100, 140])
  const light = history[history.length - 1]!
  return (
    <>
      <div
        className="[&_[data-slot=image-compare]>div:first-child>span:first-child]:[filter:brightness(var(--exposure))]"
        style={{ '--exposure': light + '%' } as React.CSSProperties}
      >
        <ImageCompare
          before={{ src: studyPhotos.faroe, alt: 'Original' }}
          after={{ src: studyPhotos.faroe, alt: 'Edited' }}
          ratio="wide"
          aria-label="Photo divider"
          value={divider}
          onValueChange={set}
        />
      </div>
      {status('Brightness · ' + light + '%')}
      {alt('Increase brightness', () => save([...history, light + 10]), light >= 200)}
      {alt('Undo last adjustment', () => save(history.slice(0, -1)), history.length === 1)}
    </>
  )
}

export function Case105() {
  const [language, set] = useState('Italian')
  const [point, pick] = useState('Phone · 12:45')
  const [playing, start] = useState(false)
  return (
    <>
      {photo('cover')}
      {!playing && (
        <>
          {choose('Subtitles', ['Italian', 'English', 'Spanish'], language, set)}
          {choose('Resume from', ['Phone · 12:45', 'TV · 19:32'], point, pick)}
          {act('Continue watching', () => start(true))}
        </>
      )}
      {status((playing ? 'Resumed · ' : 'Saved · ') + point + ' · ' + language + ' subtitles')}
    </>
  )
}

export function Case106() {
  const [living, set] = useState(35)
  const [study, edit] = useState(50)
  return (
    <>
      {range('Living room', living, set, 0, 100, '%')}
      {range('Study', study, edit, 0, 100, '%')}
      {status('Living room ' + living + '% · Study ' + study + '%')}
      {alt('Mute study only', () => edit(0))}
    </>
  )
}

export function Case107() {
  const [time, seek] = useState(42)
  const [marks, save] = useState<number[]>([])
  const { playing, play, stop, error } = usePlayback()
  useEffect(() => {
    if (!playing) return
    const t = setInterval(() => seek((v) => Math.min(120, v + 1)), 1000)
    return () => clearInterval(t)
  }, [playing])
  return (
    <>
      {note('Episode · The crossing')}
      {range(
        'Position',
        time,
        (position) => {
          if (playing) stop()
          seek(position)
        },
        0,
        120,
        ' s',
      )}
      {alt(
        playing ? 'Pause' : 'Play preview',
        () =>
          playing
            ? stop()
            : play(
                Array.from({ length: Math.min(20, 120 - time) }, (_, i) => 220 + ((i + time) % 5) * 55),
                1,
              ),
        time === 120 && !playing,
      )}
      {act('Bookmark this position', () => save([...marks, time]), marks.includes(time))}
      {marks.map((m) => (
        <div key={m}>
          {alt('Jump to ' + m + ' s', () => {
            stop()
            seek(m)
          })}
        </div>
      ))}
      {status(error || 'At ' + time + ' seconds')}
    </>
  )
}

export function Case108() {
  const [tiles, update] = useState([
    { key: 'faroe', crop: 125 },
    { key: 'azores', crop: 105 },
  ])
  const [tile, set] = useState('Left')
  const at = tile === 'Left' ? 0 : 1
  const change = (v: Partial<(typeof tiles)[number]>) => update(tiles.map((item, i) => (i === at ? { ...item, ...v } : item)))
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        {tiles.map((t, i) => (
          <div key={i} className="overflow-hidden rounded-md">
            <div style={{ transform: 'scale(' + t.crop / 100 + ')' }}>{photo(t.key)}</div>
          </div>
        ))}
      </div>
      {choose('Tile', ['Left', 'Right'], tile, set)}
      {range('Crop zoom', tiles[at]!.crop, (v) => change({ crop: v }), 100, 180, '%')}
      {act('Replace selected photo', () => change({ key: tiles[at]!.key === 'cover' ? 'hebrides' : 'cover', crop: 100 }))}
      {status(tiles.map((t) => t.key + ' · ' + t.crop + '%').join(' / '))}
    </>
  )
}

export function Case109() {
  const [start, set] = useState(3)
  const [end, cut] = useState(24)
  const [saved, save] = useState(false)
  return (
    <>
      <Sparkline
        label="Clip timeline"
        values={Array.from({ length: 31 }, (_, i) => (i >= start && i <= end ? 2 + Math.sin(i * 3.4) : 0))}
        height={65}
      />
      {!saved && (
        <>
          {range('In point', start, set, 0, end - 1, ' s')}
          {range('Out point', end, cut, start + 1, 30, ' s')}
        </>
      )}
      {status((saved ? 'Saved clip · ' : 'Duration · ') + (end - start) + ' seconds')}
      {!saved && act('Save trim', () => save(true))}
    </>
  )
}

export function Case110() {
  const a = [220, 330, 440, 330]
  const [b, copy] = useState([440, 550, 660, 440])
  const [from, set] = useState(1)
  const [to, pick] = useState(2)
  const { play, playing, error } = usePlayback()
  return (
    <>
      {facts({ 'Section A': a.join(' · '), 'Section B': b.join(' · ') })}
      <Cluster gap="xs">
        {alt('Hear A', () => play(a))}
        {alt('Hear B', () => play(b))}
      </Cluster>
      {range('Bar from A', from, set, 1, 4)}
      {range('Position in B', to, pick, 1, 4)}
      {act('Duplicate bar', () => copy(b.map((v, i) => (i === to - 1 ? a[from - 1]! : v))))}
      {status(error || (playing ? 'Playing section' : 'B · ' + b.join(' / ')))}
    </>
  )
}
