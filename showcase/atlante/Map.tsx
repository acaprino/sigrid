// The demo's illustrated city and scan geometry share a local plane. No tile service or location permissions.
import * as React from 'react'
import { Button, Icon, Separator, Combobox } from '../../src/primitives'
import { districts, nearby, unitsPerKm, type Point, type Query, type Result } from './scan'
import city from './barcelona.svg'

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const marker = 'M0 0C-4 -5 -18 -18 -18 -30a18 18 0 1 1 36 0C18 -18 4 -5 0 0Z'
const floating = 'rounded-lg bg-raised text-ink shadow-md'

type MapProps = {
  draft: Query
  disabled: boolean
  dark: boolean
  readings: Result[][]
  onMove: (p: Point) => void
  selected?: Result
  showDots: boolean
  reportToggle: React.ReactNode
  reportHeight: number
  tools: React.ReactNode
}

export function CityMap({ draft, disabled, dark, readings, onMove, selected, showDots, tools, reportToggle, reportHeight }: MapProps) {
  const box = React.useRef<HTMLDivElement>(null)
  const [size, setSize] = React.useState({ w: 480, h: 800 })
  const [zoom, setZoom] = React.useState(1)
  const [showGrid, setShowGrid] = React.useState(true)
  const [camera, setCamera] = React.useState(draft.centre)
  const drag = React.useRef<{ dx: number; dy: number; pointer: number } | null>(null)
  const { centre, side, radius } = draft
  const { w, h } = size
  const range = unitsPerKm * radius
  const scale = Math.max(Math.max(w, h) / 2000, Math.min(w / Math.max(510, range * 2 + 40), h / Math.max(660, range * 2 + 160), 1.2) * zoom)
  const width = w / scale
  const height = h / scale
  const left = clamp(camera.x - width / 2, 0, 2000 - width)
  // Centre on the part above the report, including at the minimum zoom.
  const visibleHeight = Math.max(0, h - reportHeight) / scale
  const top = clamp(camera.y - visibleHeight / 2, 0, 2000 - visibleHeight)
  const step = 2 * range / side

  React.useLayoutEffect(() => {
    const node = box.current!
    const ro = new ResizeObserver(() => {
      if (node.clientWidth && node.clientHeight) setSize({ w: node.clientWidth, h: node.clientHeight })
    })
    ro.observe(node)
    return () => ro.disconnect()
  }, [])
  React.useEffect(() => {
    if (!drag.current) setCamera(selected ?? centre)
  }, [centre, selected])

  function move(x: number, y: number) {
    onMove({ x: Math.round(clamp(x, 350, 1650)), y: Math.round(clamp(y, 350, 1650)) })
  }
  function world(e: React.PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    return { x: left + (e.clientX - rect.left) / scale, y: top + (e.clientY - rect.top) / scale }
  }
  function finish() { drag.current = null }
  const max = Math.max(1, ...readings.map(c => c.length))
  const district = nearby(centre)
  const here = district.x === centre.x && district.y === centre.y
  const caption = here ? district.label : 'Zona ' + district.label
  return (
    <div ref={box} className="@container/city relative isolate h-full min-h-0 overflow-hidden bg-paper-2">
      <svg width="100%" height="100%" viewBox={[left, top, width, height].join(' ')}
        className="block touch-none cursor-crosshair focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
        role="group" aria-label="Mappa di Barcellona. Usa le frecce per spostare il centro." tabIndex={0}
        onKeyDown={e => {
          if (disabled) return
          const n = e.shiftKey ? 40 : 10
          const shifts: Record<string, [number, number]> = { ArrowUp: [0, -n], ArrowRight: [n, 0], ArrowDown: [0, n], ArrowLeft: [-n, 0] }
          const offset = shifts[e.key]
          if (!offset) return
          e.preventDefault()
          move(centre.x + offset[0], centre.y + offset[1])
        }}
        onPointerDown={e => {
          if (disabled || !e.isPrimary || e.button !== 0) return
          const p = world(e)
          const pin = Math.hypot((p.x - centre.x) * scale, (p.y - centre.y) * scale + 25) < 27
          drag.current = { dx: pin ? p.x - centre.x : 0, dy: pin ? p.y - centre.y : 0, pointer: e.pointerId }
          e.currentTarget.setPointerCapture(e.pointerId)
          if (!pin) move(p.x, p.y)
        }}
        onPointerMove={e => {
          const start = drag.current
          if (!start || e.pointerId !== start.pointer || disabled) return
          const p = world(e)
          move(p.x - start.dx, p.y - start.dy)
        }} onPointerUp={finish} onLostPointerCapture={finish} onPointerCancel={finish}
      >
        <image href={city} x="0" y="0" width="2000" height="2000" style={dark ? { filter: 'invert(1) hue-rotate(180deg) brightness(1.3) contrast(.78)' } : undefined} />
        {showGrid && (
          <g transform={`translate(${centre.x - range} ${centre.y - range})`} className="text-accent-mark" fill="currentColor">
            {Array.from({ length: side * side }, (_, i) => {
              const tile = readings[i]
              return <rect key={i} x={i % side * step} y={Math.floor(i / side) * step} width={step} height={step}
                fillOpacity={tile ? 0.06 + 0.33 * tile.length / max : 0.035}
                stroke="currentColor" strokeOpacity={0.45} strokeWidth={0.65 / scale} />
            })}
            <rect width={range * 2} height={range * 2} fill="none" stroke="currentColor" strokeWidth={1.6 / scale} />
          </g>
        )}
        {showDots && readings.map((items, i) => items[0] && (
          <circle key={i} cx={items[0].x} cy={items[0].y} r={3.8 / scale} className="fill-accent-mark"
            stroke="white" strokeWidth={1.5 / scale} />
        ))}
        <g transform={`translate(${centre.x} ${centre.y}) scale(${1 / scale})`} className="cursor-grab active:cursor-grabbing">
          <circle r="24" className="fill-accent-mark" opacity=".14" />
          <circle r="12" className="fill-accent-mark" opacity=".23" />
          <path d={marker} className="fill-accent-mark drop-shadow-md" stroke="white" strokeWidth="2.5" />
          <circle cy="-30" r="6.8" fill="white" />
        </g>
        {selected && <g transform={`translate(${selected.x} ${selected.y}) scale(${1 / scale})`}>
          <circle r="9" stroke="white" strokeWidth="3" className="fill-primary" />
          <rect x="-112" y="-49" width="224" height="32" rx="8" className="fill-raised" />
          <text y="-28" textAnchor="middle" className="fill-ink text-sm font-medium">{selected.name}</text>
        </g>}
      </svg>
      <div className="absolute inset-x-4 top-4 flex items-start justify-between gap-3">
        <div className={floating + ' flex min-w-0 max-w-xs flex-1 items-center px-3 py-1'}>
          <Icon name="search" className="size-4 shrink-0 text-ink-mute" />
          <Combobox aria-label="Cerca un quartiere" triggerLabel="Scegli un quartiere" variant="quiet"
            options={districts} value={here ? district.value : null} placeholder={caption} disabled={disabled}
            onValueChange={v => {
              const point = districts.find(d => d.value === v)
              if (point) { onMove(point); setCamera(point) }
            }} />
        </div>
        <div className={floating + ' flex flex-col gap-1 p-1'}>
          <Button size="icon" variant="ghost" aria-label="Griglia" title="Mostra o nascondi la griglia" aria-pressed={showGrid}
            onAction={() => setShowGrid(!showGrid)}><Icon name="layers" /></Button>
          {reportToggle && <><Separator />{reportToggle}</>}
        </div>
      </div>
      <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2"
        hidden={reportHeight > 0 && h - reportHeight < 280}
        style={reportHeight ? { bottom: reportHeight + 16 } : undefined}>
        <div className="flex min-w-0 flex-col items-start gap-3">
          <div className="flex flex-col gap-1 rounded-md bg-raised/90 px-2 py-1 text-xs font-medium text-ink-soft">
            <span>250 m</span>
            <span className="h-1 border-x border-b border-current" style={{ width: unitsPerKm * 0.25 * scale }} />
          </div>
          {tools}
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className={floating}>
            <Button variant="ghost" size="icon" aria-label="Ricentra mappa" title="Ricentra mappa"
              onAction={() => { setCamera(centre); setZoom(1) }}><Icon name="target" /></Button>
          </div>
          <div className={floating + ' flex flex-col'}>
            <Button variant="ghost" size="icon" aria-label="Ingrandisci" disabled={zoom >= 2.5}
              onAction={() => setZoom(Math.min(zoom * 1.25, 2.5))}><Icon name="plus" /></Button>
            <Separator />
            <Button variant="ghost" size="icon" aria-label="Riduci" disabled={zoom <= 0.65}
              onAction={() => setZoom(Math.max(zoom / 1.25, 0.65))}><Icon name="minus" /></Button>
          </div>
        </div>
      </div>
    </div>
  )
}
