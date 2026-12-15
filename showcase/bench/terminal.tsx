// Isolated bench for `Terminal`, `OverviewStrip` (@acaprino/sigrid/terminal), `MotionText`, `DotMatrix`,
// `Milestone`, `MaterialSurface`, `VoiceOrb`, and `FrameSurface` (@acaprino/sigrid/primitives).
// Zero inline styles, zero custom CSS classes, single solid primary button on the page (R3), zero nested raised cards (R4).
import * as React from 'react'
import { applyMotionSettings, useMotionSettings } from '../../src/index'
import {
  Badge,
  Button,
  Card,
  Cluster,
  Column,
  DotMatrix,
  FrameSurface,
  Heading,
  MaterialSurface,
  Milestone,
  MotionText,
  Separator,
  Text,
  VoiceOrb,
  type FrameKeyEvent,
  type FramePointerEvent,
  type FrameSize,
  type FrameSurfaceHandle,
  type FrameWheelEvent,
  type MaterialSurfaceProps,
} from '../../src/primitives'
import { useCommand } from '../../src/assemblies'
import {
  OverviewStrip,
  Terminal,
  terminalLook,
  textExtent,
  type OverviewMark,
  type TerminalBufferView,
  type TerminalHandle,
} from '../../src/terminal'

type SurfaceTexture = NonNullable<MaterialSurfaceProps['texture']>

const STATUS_ITEMS = [
  { phrase: 'Build queued', label: 'Continue' },
  { phrase: 'Tests running', label: 'Confirm' },
  { phrase: 'Release ready', label: 'Publish' },
] as const

const MATRIX_STATES: readonly {
  readonly id: 'idle' | 'wave' | 'peak'
  readonly ariaLabel: string
  readonly rows: readonly (readonly number[])[]
}[] = [
  {
    id: 'idle',
    ariaLabel: 'Signal matrix: idle',
    rows: [
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0.5, 0.8, 0.8, 0.5, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: 'wave',
    ariaLabel: 'Signal matrix: wave',
    rows: [
      [0, 0, 0.7, 0, 0, 0, 0, 0, 0.7, 0, 0, 0],
      [0, 0.8, 1, 0.8, 0, 0, 0, 0.8, 1, 0.8, 0, 0],
      [0.6, 1, 1, 1, 0.6, 0, 0.6, 1, 1, 1, 0.6, 0],
      [0, 0, 0, 0, 0.8, 1, 0.8, 0, 0, 0, 0, 0.6],
      [0, 0, 0, 0, 0, 0.7, 0, 0, 0, 0, 0, 0],
    ],
  },
  {
    id: 'peak',
    ariaLabel: 'Signal matrix: peak',
    rows: [
      [0.5, 0.8, 1, 1, 0.8, 0.5, 0.5, 0.8, 1, 1, 0.8, 0.5],
      [0.8, 1, 1, 1, 1, 0.8, 0.8, 1, 1, 1, 1, 0.8],
      [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
      [0.8, 1, 1, 1, 1, 0.8, 0.8, 1, 1, 1, 1, 0.8],
      [0, 0.6, 0.9, 0.9, 0.6, 0, 0, 0.6, 0.9, 0.9, 0.6, 0],
    ],
  },
]

const SURFACE_TEXTURES: readonly SurfaceTexture[] = [
  'mesh',
  'paper',
  'silk',
  'fibra',
  'node-pulse',
  'ember-glow',
]

const SILK_LEVELS = [0.2, 0.55, 0.9] as const

const VOICE_STATES = [
  { id: 'idle', label: 'Idle', level: 0 },
  { id: 'listening', label: 'Listening', level: 0.45 },
  { id: 'thinking', label: 'Thinking', level: 0.65 },
  { id: 'speaking', label: 'Speaking', level: 0.92 },
] as const

const ARCHIVED_LINES = Array.from(
  { length: 10 },
  (_, index) => `archive ${String(index + 1).padStart(2, '0')} ${'='.repeat(14 + (index % 5) * 6)}`,
)

const OVERVIEW_ARCHIVE = {
  count: ARCHIVED_LINES.length,
  extent: (index: number) => textExtent(ARCHIVED_LINES[index] ?? ''),
} as const

const INITIAL_TRANSCRIPT = [
  'BOOT: Sigrid terminal ready',
  ...Array.from({ length: 52 }, (_, index) => {
    const step = index + 1
    if (step === 4 || step === 20 || step === 38) return `error: check step ${step} failed, retrying`
    if (step === 12) return `warn: cache cold on worker ${step}`
    return `${String(step).padStart(3, '0')} compiled module ${step}`
  }),
  'sigrid$ ready',
].join('\r\n')

const isAppShortcut = (event: KeyboardEvent): boolean =>
  (event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'k'

/** Draws a deterministic offscreen bitmap using the active page tokens (no network fetches). */
async function renderSampleFrame(
  size: FrameSize,
  fit: 'fill' | 'contain',
  mark: { x: number; y: number } | null,
): Promise<ImageBitmap> {
  const width = fit === 'contain' ? 320 : Math.max(1, Math.round(size.width))
  const height = fit === 'contain' ? 180 : Math.max(1, Math.round(size.height))
  const style = getComputedStyle(document.documentElement)
  const token = (name: string) => style.getPropertyValue(name).trim() || 'CanvasText'
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(width * size.dpr))
  canvas.height = Math.max(1, Math.round(height * size.dpr))
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.scale(size.dpr, size.dpr)
    ctx.fillStyle = token('--color-paper')
    ctx.fillRect(0, 0, width, height)
    ctx.strokeStyle = token('--color-border')
    for (let x = 0; x <= width; x += 40) {
      ctx.beginPath()
      ctx.moveTo(x, 0)
      ctx.lineTo(x, height)
      ctx.stroke()
    }
    for (let y = 0; y <= height; y += 40) {
      ctx.beginPath()
      ctx.moveTo(0, y)
      ctx.lineTo(width, y)
      ctx.stroke()
    }
    ctx.fillStyle = token('--color-ink')
    ctx.font = `14px ${token('--font-sans')}`
    ctx.fillText(`${width} × ${height} (${fit})`, 12, 24)
    if (mark) {
      ctx.fillStyle = token('--color-accent')
      ctx.beginPath()
      ctx.arc(mark.x, mark.y, 6, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  return createImageBitmap(canvas)
}

export default function TerminalBench() {
  // 1. Terminal + OverviewStrip state
  const terminalId = React.useId()
  const terminalRef = React.useRef<TerminalHandle>(null)
  const terminalHostRef = React.useRef<HTMLDivElement>(null)
  const typedLineRef = React.useRef('')
  const probeCountRef = React.useRef(0)

  const [termReady, setTermReady] = React.useState(false)
  const [termCols, setTermCols] = React.useState(0)
  const [termRows, setTermRows] = React.useState(0)
  const [termResizes, setTermResizes] = React.useState(0)
  const [termWrites, setTermWrites] = React.useState(0)
  const [termDataCount, setTermDataCount] = React.useState(0)
  const [lastCmd, setLastCmd] = React.useState('none')
  const [termReadOnly, setTermReadOnly] = React.useState(false)
  const [appKeyHits, setAppKeyHits] = React.useState(0)
  const [blockedKeyHits, setBlockedKeyHits] = React.useState(0)
  const [buffer, setBuffer] = React.useState<TerminalBufferView | null>(null)
  const [bufferTick, setBufferTick] = React.useState(0)
  const [overviewSeeks, setOverviewSeeks] = React.useState(0)
  const [lastSeek, setLastSeek] = React.useState(-1)
  const [archiveSeeks, setArchiveSeeks] = React.useState(0)
  const [lastArchiveSeek, setLastArchiveSeek] = React.useState(-1)
  const [lookInfo, setLookInfo] = React.useState<{
    scheme: string
    background: string
    foreground: string
  }>({ scheme: 'light', background: '', foreground: '' })

  // 2. MotionText, DotMatrix, Milestone state
  const [statusIdx, setStatusIdx] = React.useState(0)
  const [matrixIdx, setMatrixIdx] = React.useState(0)
  const [milestoneCount, setMilestoneCount] = React.useState(0)

  // 3. MaterialSurface & VoiceOrb state
  const [surfaceIdx, setSurfaceIdx] = React.useState(0)
  const [silkIdx, setSilkIdx] = React.useState(0)
  const [voiceIdx, setVoiceIdx] = React.useState(0)
  const { off } = useMotionSettings()
  const live = !off.includes('live')

  // 4. FrameSurface state
  const frameRef = React.useRef<FrameSurfaceHandle>(null)
  const [frameFit, setFrameFit] = React.useState<'fill' | 'contain'>('fill')
  const [frameSize, setFrameSize] = React.useState<FrameSize | null>(null)
  const [frameDraws, setFrameDraws] = React.useState(0)
  const [framePointerCount, setFramePointerCount] = React.useState(0)
  const [lastFramePointer, setLastFramePointer] = React.useState('none')
  const [frameWheelCount, setFrameWheelCount] = React.useState(0)
  const [frameKeyCount, setFrameKeyCount] = React.useState(0)
  const [lastFrameKey, setLastFrameKey] = React.useState('none')

  // Register app commands inside `test-bench.tsx`'s `CommandsProvider` to verify `appKeys` passthrough vs isolation.
  useCommand({
    id: 'bench.terminal.app-shortcut',
    label: 'Terminal app shortcut',
    keys: 'Ctrl+Shift+K',
    run: () => setAppKeyHits((n) => n + 1),
  })
  useCommand({
    id: 'bench.terminal.blocked-shortcut',
    label: 'Terminal blocked shortcut',
    keys: 'Ctrl+Shift+J',
    run: () => setBlockedKeyHits((n) => n + 1),
  })

  // Write initial multi-line transcript once xterm mounts cleanly.
  React.useEffect(() => {
    const handle = terminalRef.current
    if (!handle?.terminal) return
    setTermReady(true)
    handle.write(INITIAL_TRANSCRIPT, () => {
      setTermWrites((n) => n + 1)
    })
  }, [])

  // Keep `terminalLook` telemetry synced with the document's live light/dark scheme and theme.
  React.useEffect(() => {
    const host = terminalHostRef.current
    if (!host) return
    const syncLook = () => {
      const resolved = terminalLook(host)
      setLookInfo({
        scheme: resolved.scheme,
        background: resolved.theme.background ?? '',
        foreground: resolved.theme.foreground ?? '',
      })
    }
    syncLook()
    const observer = new MutationObserver(syncLook)
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-scheme', 'data-theme', 'class', 'style'],
    })
    return () => observer.disconnect()
  }, [])

  const handleTerminalData = React.useCallback((data: string) => {
    setTermDataCount((n) => n + 1)
    for (const ch of data) {
      if (ch === '\r') {
        const line = typedLineRef.current
        typedLineRef.current = ''
        if (line) setLastCmd(line)
        terminalRef.current?.write(
          `\r\n${line ? `echo: ${line}\r\n` : ''}sigrid$ `,
          () => setTermWrites((n) => n + 1),
        )
      } else if (ch === '\x7f') {
        if (typedLineRef.current) {
          typedLineRef.current = typedLineRef.current.slice(0, -1)
          terminalRef.current?.write('\b \b')
        }
      } else if (ch >= ' ') {
        typedLineRef.current += ch
        terminalRef.current?.write(ch)
      }
    }
  }, [])

  const handleTerminalResize = React.useCallback((cols: number, rows: number) => {
    setTermCols(cols)
    setTermRows(rows)
    setTermResizes((n) => n + 1)
  }, [])

  const handleBufferChange = React.useCallback((view: TerminalBufferView) => {
    setBuffer(view)
    setBufferTick((n) => n + 1)
  }, [])

  const writeProbeLine = React.useCallback(() => {
    probeCountRef.current += 1
    const seq = probeCountRef.current
    terminalRef.current?.write(`\r\nprobe-output-${seq}\r\nsigrid$ `, () => {
      setTermWrites((n) => n + 1)
    })
  }, [])

  const handleOverviewSeek = React.useCallback((line: number) => {
    setOverviewSeeks((n) => n + 1)
    setLastSeek(line)
    terminalRef.current?.scrollToLine(line)
  }, [])

  const handleArchiveSeek = React.useCallback((line: number) => {
    setArchiveSeeks((n) => n + 1)
    setLastArchiveSeek(line)
  }, [])

  const overviewMarks = React.useMemo<OverviewMark[]>(() => {
    if (!buffer) return []
    const marks: OverviewMark[] = []
    for (let i = 0; i < buffer.length; i += 1) {
      const text = buffer.line(i)
      if (text.startsWith('error:')) marks.push({ line: i, tone: 'destructive' })
      else if (text.startsWith('warn:')) marks.push({ line: i, tone: 'warning' })
    }
    return marks
    // Recompute when xterm buffer content updates (`bufferTick`).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buffer, bufferTick])

  const drawFrame = React.useCallback(
    (size: FrameSize, fitMode: 'fill' | 'contain', mark: { x: number; y: number } | null) => {
      void renderSampleFrame(size, fitMode, mark).then(async (bitmap) => {
        const painted = await frameRef.current?.draw(bitmap)
        if (painted) setFrameDraws((n) => n + 1)
      })
    },
    [],
  )

  const handleFrameSize = React.useCallback(
    (size: FrameSize) => {
      setFrameSize(size)
      drawFrame(size, frameFit, null)
    },
    [drawFrame, frameFit],
  )

  const handleFramePointer = React.useCallback(
    (event: FramePointerEvent) => {
      if (event.kind === 'move') return
      setFramePointerCount((n) => n + 1)
      if (event.kind !== 'down') return
      const framePos = event.frame
        ? `${Math.round(event.frame.x)},${Math.round(event.frame.y)}`
        : 'none'
      setLastFramePointer(`down@${Math.round(event.x)},${Math.round(event.y)} frameHit:${framePos}`)
      if (event.frame && frameRef.current?.size) {
        drawFrame(frameRef.current.size, frameFit, {
          x: Math.round(event.frame.x),
          y: Math.round(event.frame.y),
        })
      }
    },
    [drawFrame, frameFit],
  )

  const handleFrameWheel = React.useCallback((_event: FrameWheelEvent) => {
    setFrameWheelCount((n) => n + 1)
  }, [])

  const handleFrameKey = React.useCallback((event: FrameKeyEvent) => {
    if (event.kind !== 'down') return
    setFrameKeyCount((n) => n + 1)
    setLastFrameKey(event.key)
  }, [])

  const toggleFrameFit = React.useCallback(() => {
    setFrameFit((prev) => {
      const next = prev === 'fill' ? 'contain' : 'fill'
      const currentSize = frameRef.current?.size
      if (currentSize) drawFrame(currentSize, next, null)
      return next
    })
  }, [drawFrame])

  const redrawFrame = React.useCallback(() => {
    const currentSize = frameRef.current?.size
    if (currentSize) drawFrame(currentSize, frameFit, null)
  }, [drawFrame, frameFit])

  const clearFrame = React.useCallback(() => {
    frameRef.current?.clear()
  }, [])

  const activeStatus = STATUS_ITEMS[statusIdx]!
  const activeMatrix = MATRIX_STATES[matrixIdx]!
  const activeTexture = SURFACE_TEXTURES[surfaceIdx]!
  const activeSilkLevel = SILK_LEVELS[silkIdx]!
  const activeVoice = VOICE_STATES[voiceIdx]!

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Terminal and displays bench</Heading>
        <Text variant="muted" data-testid="terminal-telemetry">
          {`termReady:${String(termReady)} termCols:${termCols} termRows:${termRows} termResizes:${termResizes} termWrites:${termWrites} termLines:${buffer?.length ?? 0} termViewportY:${buffer?.viewportY ?? 0} termDataCount:${termDataCount} lastCmd:${lastCmd} appKeyHits:${appKeyHits} blockedKeyHits:${blockedKeyHits} lookScheme:${lookInfo.scheme} readOnly:${String(termReadOnly)} overviewSeeks:${overviewSeeks} lastSeek:${lastSeek} archiveSeeks:${archiveSeeks} lastArchiveSeek:${lastArchiveSeek} statusIdx:${statusIdx} matrixState:${activeMatrix.id} milestoneCount:${milestoneCount} surfaceTex:${activeTexture} silkLevel:${activeSilkLevel} voiceState:${activeVoice.id} voiceLevel:${Math.round(activeVoice.level * 100)} frameW:${Math.round(frameSize?.width ?? 0)} frameH:${Math.round(frameSize?.height ?? 0)} frameDraws:${frameDraws} frameFit:${frameFit} framePointers:${framePointerCount} lastPointer:${lastFramePointer} frameWheels:${frameWheelCount} frameKeys:${frameKeyCount} lastFrameKey:${lastFrameKey}`}
        </Text>
      </Column>

      {/* 1. Terminal + OverviewStrip (@acaprino/sigrid/terminal) */}
      <Column as="section" gap="md" data-testid="terminal-section">
        <Heading level={2}>Terminal and overview strip</Heading>
        <Cluster gap="md" wrap>
          <Button variant="outline" onClick={writeProbeLine}>
            Write line
          </Button>
          <Button variant="outline" onClick={() => terminalRef.current?.focus()}>
            Focus shell
          </Button>
          <Button
            variant="outline"
            aria-pressed={termReadOnly}
            onClick={() => setTermReadOnly((v) => !v)}
          >
            Read only
          </Button>
        </Cluster>
        <div
          ref={terminalHostRef}
          data-testid="terminal-frame"
          className="flex h-64 min-w-0 gap-1 overflow-hidden rounded-md border border-line bg-paper p-1"
        >
          <div className="h-full min-h-0 min-w-0 flex-1">
            <Terminal
              ref={terminalRef}
              id={terminalId}
              aria-label="Workspace shell"
              readOnly={termReadOnly}
              onData={handleTerminalData}
              onResize={handleTerminalResize}
              onBufferChange={handleBufferChange}
              appKeys={isAppShortcut}
            />
          </div>
          {buffer ? (
            <OverviewStrip
              aria-controls={terminalId}
              aria-label="Terminal buffer overview"
              count={buffer.length}
              extent={(index) => textExtent(buffer.line(index))}
              viewport={{ start: buffer.viewportY, size: buffer.rows }}
              columns={Math.min(buffer.cols, 80)}
              marks={overviewMarks}
              archive={OVERVIEW_ARCHIVE}
              revision={bufferTick}
              onSeek={handleOverviewSeek}
              onArchiveSeek={handleArchiveSeek}
            />
          ) : null}
        </div>
        <Text
          variant="note"
          data-testid="terminal-look-readout"
          data-look-scheme={lookInfo.scheme}
          data-look-bg={lookInfo.background}
          data-look-fg={lookInfo.foreground}
        >
          {`Terminal look: ${lookInfo.scheme} · ${termCols} × ${termRows} · Ctrl+Shift+K passes to app`}
        </Text>
      </Column>

      <Separator decorative />

      {/* 2. MotionText, DotMatrix and Milestone (sole solid primary button on the page satisfies R3) */}
      <Column as="section" gap="md" data-testid="motion-display-section">
        <Heading level={2}>Motion displays and milestone</Heading>

        <Column gap="sm" data-testid="motion-text-host">
          <Heading level={3} size="card" data-testid="motion-text-word">
            <MotionText by="word" effect="slide">
              {activeStatus.phrase}
            </MotionText>
          </Heading>
          <Text variant="strong" data-testid="motion-text-morph">
            <MotionText by="morph">{activeStatus.label}</MotionText>
          </Text>
          <Cluster gap="md" wrap>
            <Button
              variant="outline"
              onClick={() => setStatusIdx((i) => (i + 1) % STATUS_ITEMS.length)}
            >
              Cycle status
            </Button>
          </Cluster>
        </Column>

        <Column width="form" gap="sm" data-testid="dot-matrix-host">
          <DotMatrix rows={activeMatrix.rows} aria-label={activeMatrix.ariaLabel} />
          <Cluster gap="md" wrap>
            <Button
              variant="outline"
              onClick={() => setMatrixIdx((i) => (i + 1) % MATRIX_STATES.length)}
            >
              Cycle matrix
            </Button>
          </Cluster>
        </Column>

        <Column gap="sm" data-testid="milestone-host">
          <Milestone trigger={milestoneCount}>
            <Cluster gap="sm" align="center" wrap>
              <Badge tone="success" data-testid="milestone-badge">
                {milestoneCount === 0 ? 'Ready' : `Completed #${milestoneCount}`}
              </Badge>
              <Text variant="strong" data-testid="milestone-label">
                {milestoneCount === 1
                  ? '1 milestone completed'
                  : `${milestoneCount} milestones completed`}
              </Text>
            </Cluster>
          </Milestone>
          <Cluster gap="md" wrap>
            <Button onClick={() => setMilestoneCount((n) => n + 1)}>
              Complete milestone
            </Button>
          </Cluster>
        </Column>
      </Column>

      <Separator decorative />

      {/* 3. MaterialSurface and VoiceOrb */}
      <Column as="section" gap="md" data-testid="surfaces-section">
        <Heading level={2}>Material surface and voice orb</Heading>

        <Column gap="sm" data-testid="material-surface-host">
          <MaterialSurface texture={activeTexture} level={activeSilkLevel} shader>
            {activeTexture === 'node-pulse' || activeTexture === 'ember-glow' ? (
              <Column pad="md" gap="xs">
                <Card
                  level={3}
                  title={`Surface backdrop: ${activeTexture}`}
                  description="Readable card preserved over dark artwork textures."
                />
              </Column>
            ) : activeTexture === 'fibra' ? (
              <Column pad="md" gap="xs">
                <Text variant="strong">Surface backdrop: fibra</Text>
                <Text variant="soft">
                  Layered tokens maintain readable contrast in light and dark schemes.
                </Text>
              </Column>
            ) : (
              <Column gap="xs">
                <Text variant="strong">{`Surface backdrop: ${activeTexture}`}</Text>
                <Text variant="soft">
                  Layered tokens maintain readable contrast in light and dark schemes.
                </Text>
              </Column>
            )}
          </MaterialSurface>
          <Cluster gap="md" wrap>
            <Button
              variant="outline"
              onClick={() => setSurfaceIdx((i) => (i + 1) % SURFACE_TEXTURES.length)}
            >
              Cycle texture
            </Button>
            <Button
              variant="outline"
              onClick={() => setSilkIdx((i) => (i + 1) % SILK_LEVELS.length)}
            >
              Step silk
            </Button>
            <Button
              variant="outline"
              aria-pressed={live}
              onClick={() => applyMotionSettings({ off: live ? [...off, 'live'] : off.filter((name) => name !== 'live') })}
            >
              Live values
            </Button>
          </Cluster>
        </Column>

        <Column gap="md" align="start" data-testid="voice-orb-host">
          <VoiceOrb label={activeVoice.label} level={activeVoice.level} />
          <Cluster gap="md" wrap>
            <Button
              variant="outline"
              onClick={() => setVoiceIdx((i) => (i + 1) % VOICE_STATES.length)}
            >
              Cycle voice state
            </Button>
          </Cluster>
        </Column>
      </Column>

      <Separator decorative />

      {/* 4. FrameSurface */}
      <Column as="section" gap="md" data-testid="frame-surface-section">
        <Heading level={2}>Frame surface</Heading>
        <Cluster gap="md" wrap>
          <Button variant="outline" onClick={toggleFrameFit}>
            Toggle fit
          </Button>
          <Button variant="outline" onClick={redrawFrame}>
            Draw frame
          </Button>
          <Button variant="outline" onClick={clearFrame}>
            Clear frame
          </Button>
        </Cluster>
        <div
          data-testid="frame-surface-frame"
          className="h-56 w-full min-w-0 overflow-hidden rounded-lg border border-line"
        >
          <FrameSurface
            ref={frameRef}
            label="Live frame canvas"
            fit={frameFit}
            settleMs={60}
            onSize={handleFrameSize}
            onPointer={handleFramePointer}
            onWheel={handleFrameWheel}
            onKey={handleFrameKey}
            appKeys={isAppShortcut}
          />
        </div>
      </Column>
    </Column>
  )
}
