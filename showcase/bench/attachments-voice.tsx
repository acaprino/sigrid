// Isolated bench for Batch 8E (`AttachmentsSection`, `AttachmentMarks`, `AttachmentViewer`, `FileDrop`,
// `VoiceRecorder`, `TurntablePlayer`, `Dictation`, `Transcript`).
// Uses strictly inline PNG/SVG data URIs and a generated silent PCM WAV data URI (zero external network fetches),
// zero inline styles, zero custom classes, at most one solid button per region (R3), and zero nested raised cards (R4).
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider, type AttachPayload } from '../../src'
import {
  Button,
  Card,
  Cluster,
  Column,
  Heading,
  Separator,
  Text,
} from '../../src/primitives'
import {
  AttachmentMarks,
  FileDrop,
  Transcript,
  type AudioPlayerHandle,
  type FileDropRefusal,
  type TranscriptSegment,
  type TranscriptSpeaker,
} from '../../src/components'
import {
  AttachmentsSection,
  AttachmentViewer,
  Dictation,
  TurntablePlayer,
  VoiceRecorder,
  type AttachmentView,
  type AttachmentViewerHandle,
  type AttachmentViewerStatus,
  type TurntableTrack,
  type ViewerPage,
  type ViewerScrollPosition,
  type VoiceTake,
} from '../../src/assemblies'

// Small blurred preview and full thumbnail in PNG base64 (Thumbnail's accepted data URL format).
const COVER_PREVIEW =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAIAgMAAAC5YVYYAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAIElEQVR42mNgYGBgEGBicGDgYGBiamJS0GTcz8D4nwEAExEC7Ga7mv4AAAAASUVORK5CYII='
const COVER_THUMBNAIL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACAAAAAgAgMAAAAOFJJnAAAADFBMVEXP4/P22Yp/rotahW93RPQoAAAAdklEQVR42pXOsQ3CQBBE0Xcrn3QhAQVYRC7DJZiAfg7KcRWURAEIEywEBA6Y6Gu0mv38nQsBxZwwOCRgD54eCZv7z1r73px6bukvRCA6LQQTY2hZhRGTa76I27FYUy2yqqIZSLHzosxirOoyYN0yUT8OZduVfwOb2RSWdiDqewAAAABJRU5ErkJggg=='

const drawViewerPage = (bg: string, bar: string, accent: string, title: string): string =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500"><rect width="800" height="500" fill="${bg}"/><rect x="48" y="48" width="260" height="28" rx="6" fill="${bar}"/><rect x="48" y="104" width="704" height="14" rx="4" fill="${accent}" opacity="0.45"/><rect x="48" y="136" width="612" height="14" rx="4" fill="${accent}" opacity="0.35"/><rect x="48" y="192" width="704" height="220" rx="12" fill="${bar}" opacity="0.16"/><text x="64" y="456" font-family="sans-serif" font-size="22" fill="${bar}">${title}</text></svg>`,
  )}`

const VIEWER_PAGE_SVGS = [
  drawViewerPage('#f7f6f2', '#263248', '#526582', 'Page 1 — Quarterly summary'),
  drawViewerPage('#f3f6f4', '#234236', '#4c7a67', 'Page 2 — Revenue metrics'),
  drawViewerPage('#f6f3f7', '#3f2c4f', '#6d5085', 'Page 3 — Appendix notes'),
] as const

/** Builds a spec-compliant silent 16-bit mono PCM WAV data URI (`data:audio/wav;base64,...`) without network fetches. */
function makeSilentWavDataUrl(seconds: number, sampleRate = 8000): string {
  const dataBytes = seconds * sampleRate * 2
  // 44-byte RIFF/WAVE header + 1 leading zero byte = 45 bytes (exact multiple of 3 for clean Base64 concatenation).
  const head = new Uint8Array(45)
  const view = new DataView(head.buffer)
  const writeAscii = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
  }
  writeAscii(0, 'RIFF')
  view.setUint32(4, 36 + dataBytes, true)
  writeAscii(8, 'WAVEfmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeAscii(36, 'data')
  view.setUint32(40, dataBytes, true)

  let binary = ''
  for (let i = 0; i < head.length; i += 1) binary += String.fromCharCode(head[i]!)
  const remaining = dataBytes - 1
  const triples = Math.floor(remaining / 3)
  const tail = remaining % 3
  const tailBase64 = tail === 1 ? 'AA==' : tail === 2 ? 'AAA=' : ''
  return `data:audio/wav;base64,${btoa(binary)}${'AAAA'.repeat(triples)}${tailBase64}`
}

const SINGLE_WAV_SECONDS = 16
const SILENT_WAV_URL = makeSilentWavDataUrl(SINGLE_WAV_SECONDS)

const INITIAL_ATTACHMENTS: readonly AttachmentView<string>[] = [
  {
    id: 'att-report',
    kind: 'file',
    title: 'Quarterly report.pdf',
    detail: '2.4 MB',
    href: null,
    state: 'ready',
    open: 'open-report',
    remove: 'remove-att-report',
  },
  {
    id: 'att-specs',
    kind: 'link',
    title: 'Design specs',
    detail: null,
    href: 'https://example.com/specs',
    state: 'ready',
    open: 'open-specs',
    remove: 'remove-att-specs',
  },
]

const TRANSCRIPT_SPEAKERS: readonly TranscriptSpeaker[] = [
  { id: 'maya', name: 'Maya' },
]

const TRANSCRIPT_SEGMENTS: readonly TranscriptSegment[] = [
  { id: 'a', start: 0, speaker: 'maya', text: 'Hello.' },
  { id: 'b', start: 5, speaker: 'guest', text: 'Hi.' },
  { id: 'c', start: 65, speaker: 'guest', text: 'One more thing.' },
  { id: 'd', start: 90, speaker: 'observer', text: 'Noting that down.', interim: true },
]

const READONLY_SEGMENTS: readonly TranscriptSegment[] = [
  { id: 'r1', start: 10, speaker: 'maya', text: 'Final summary.' },
]

const TURNTABLE_TRACKS: readonly TurntableTrack[] = [
  { id: 't1', title: 'Low Tide', artist: 'Pale Harbor', duration: 192, artwork: 0 },
  { id: 't2', title: 'Static Bloom', artist: 'Juniper Wire', duration: 167, artwork: 1 },
  { id: 't3', title: 'Night Signal', artist: 'The Quiet Hours', duration: 245, artwork: 2 },
]

const SINGLE_PLAIN_TRACKS: readonly TurntableTrack[] = [
  {
    id: 'single',
    title: 'Single Cut',
    artist: 'Field Desk',
    duration: SINGLE_WAV_SECONDS,
    src: SILENT_WAV_URL,
    artwork: 0,
  },
]

const CONTROLLED_VOICE_PEAKS = [0.2, 0.9, 0.4, 0.7] as const
const DICTATION_LEVELS = [0.2, 0.9] as const
const FILE_DROP_ACCEPT = { 'text/csv': ['.csv'], 'application/pdf': ['.pdf'] }

export default function AttachmentsVoiceBench() {
  // 1. AttachmentsSection
  const [attachments, setAttachments] = React.useState<AttachmentView<string>[]>(() => [...INITIAL_ATTACHMENTS])
  const [lastAttAction, setLastAttAction] = React.useState('none')
  const [lastAttachSummary, setLastAttachSummary] = React.useState('none')
  const [neededThumbs, setNeededThumbs] = React.useState<string[]>([])
  // Every ask, also a repeated one: the section asks once per listed attachment.
  const [thumbAsks, setThumbAsks] = React.useState(0)
  const nextAttId = React.useRef(1)
  const coverReady = attachments.some(({ id, state }) => id === 'upload-cover' && state === 'ready')

  // 2. AttachmentMarks (dynamic counter)
  const [liveMarks, setLiveMarks] = React.useState<readonly { kind: 'file' | 'link' | 'email' }[]>([])

  // 3. AttachmentViewer
  const [viewerMode, setViewerMode] = React.useState<'ready' | 'loading' | 'error' | null>(null)
  const [viewerZoom, setViewerZoom] = React.useState(1)
  const [viewerRotation, setViewerRotation] = React.useState(0)
  const [loadedPages, setLoadedPages] = React.useState<number[]>([])
  const [originalOpens, setOriginalOpens] = React.useState(0)
  const inlineViewerRef = React.useRef<AttachmentViewerHandle>(null)
  const [inlineViewerZoom, setInlineViewerZoom] = React.useState(1)
  const [inlineViewerRotation, setInlineViewerRotation] = React.useState(0)
  const [inlineLoadedPages, setInlineLoadedPages] = React.useState<number[]>([])
  const [inlineScrollPos, setInlineScrollPos] = React.useState<ViewerScrollPosition | null>(null)
  const [inlineSyncOn, setInlineSyncOn] = React.useState(true)

  // 4. FileDrop
  const [droppedFiles, setDroppedFiles] = React.useState<string[]>([])
  const [fileDropError, setFileDropError] = React.useState<string | null>(null)
  const [lastDropRefusal, setLastDropRefusal] = React.useState('none')
  const [fileDropBusy, setFileDropBusy] = React.useState(false)
  const [fileDropMultiple, setFileDropMultiple] = React.useState(true)

  // 5. Transcript
  const [txTime, setTxTime] = React.useState<number>(6)
  const [lastTxSeek, setLastTxSeek] = React.useState('none')
  const [readonlyEmpty, setReadonlyEmpty] = React.useState(false)

  // 6. Dictation
  const [dictListening, setDictListening] = React.useState(false)
  const [dictText, setDictText] = React.useState('')
  const [dictBusy, setDictBusy] = React.useState(false)
  const [dictError, setDictError] = React.useState(false)
  const [dictStarts, setDictStarts] = React.useState(0)
  const [dictStops, setDictStops] = React.useState(0)
  const [showFocusedDictation, setShowFocusedDictation] = React.useState(false)

  // 7. TurntablePlayer
  const turntableRef = React.useRef<AudioPlayerHandle>(null)
  const [ttTrack, setTtTrack] = React.useState('none')
  const [ttTime, setTtTime] = React.useState(0)
  const [ttPlaying, setTtPlaying] = React.useState(false)

  // 8. VoiceRecorder
  const voiceRef = React.useRef<AudioPlayerHandle>(null)
  const [vrStarts, setVrStarts] = React.useState(0)
  const [vrStops, setVrStops] = React.useState(0)
  const [vrDiscards, setVrDiscards] = React.useState(0)
  const [vrSends, setVrSends] = React.useState(0)
  const [vrSentDuration, setVrSentDuration] = React.useState(0)
  const [vrCtrlPlaying, setVrCtrlPlaying] = React.useState(false)
  const [vrCtrlBusyError, setVrCtrlBusyError] = React.useState(false)

  // 9. Italian localization specimen
  const [showItalian, setShowItalian] = React.useState(false)

  const handleAttachmentAction = React.useCallback((action: string) => {
    setLastAttAction(action)
    if (action === 'retry-cover') {
      setAttachments((current) =>
        current.map((item) => (item.id === 'upload-cover' ? { ...item, state: 'ready', retry: null } : item)),
      )
      return
    }
    if (action === 'open-report') {
      setViewerZoom(1)
      setViewerRotation(0)
      setLoadedPages([])
      setViewerMode('ready')
      return
    }
    if (action.startsWith('remove-')) {
      setAttachments((current) => current.filter((item) => item.remove !== action))
    }
  }, [])

  const handleAttach = React.useCallback((payload: AttachPayload, confirm: (ids: readonly string[]) => void) => {
    if (payload.kind === 'files') {
      const added = payload.files.map((file): AttachmentView<string> => {
        const id = `added-file-${nextAttId.current++}`
        return {
          id,
          kind: 'file',
          title: file.name,
          detail: `${Math.max(1, Math.ceil(file.size / 1024))} KB`,
          href: null,
          state: 'ready',
          open: null,
          remove: `remove-${id}`,
        }
      })
      confirm(added.map(({ id }) => id))
      setAttachments((current) => [...current, ...added])
      setLastAttachSummary(`files:${payload.files.length}`)
      return
    }
    const id = `added-link-${nextAttId.current++}`
    const addedLink: AttachmentView<string> = {
      id,
      kind: 'link',
      title: payload.title ?? payload.url,
      detail: null,
      href: payload.url,
      state: 'ready',
      open: null,
      remove: `remove-${id}`,
    }
    setAttachments((current) => [...current, addedLink])
    setLastAttachSummary(`link:${payload.url}`)
  }, [])

  const simulateUploadError = () => {
    setAttachments((current) => [
      ...current.filter((item) => item.id !== 'upload-notes' && item.id !== 'upload-cover'),
      {
        id: 'upload-notes',
        kind: 'file',
        title: 'Meeting notes.pdf',
        detail: null,
        href: null,
        open: null,
        remove: 'remove-upload-notes',
        state: 'ready',
      },
      {
        id: 'upload-cover',
        kind: 'file',
        title: 'Cover photo.jpg',
        detail: null,
        href: null,
        open: null,
        remove: 'remove-upload-cover',
        state: 'failed',
        retry: 'retry-cover',
        thumbnail: true,
      },
    ])
  }

  const viewerStatus: AttachmentViewerStatus =
    viewerMode === 'loading'
      ? { kind: 'loading', label: 'Opening the document…' }
      : viewerMode === 'error'
        ? { kind: 'error', message: 'This file could not be opened here.' }
        : { kind: 'ready' }

  const viewerPages: ViewerPage[] = React.useMemo(
    () =>
      VIEWER_PAGE_SVGS.map((src, index) => ({
        width: 800,
        height: 500,
        src: loadedPages.includes(index) ? src : undefined,
      })),
    [loadedPages],
  )

  const handleNeedPage = React.useCallback((index: number) => {
    setLoadedPages((prev) => (prev.includes(index) ? prev : [...prev, index]))
  }, [])

  const inlineViewerPages: ViewerPage[] = React.useMemo(
    () =>
      VIEWER_PAGE_SVGS.map((src, index) => ({
        width: 800,
        height: 500,
        src: inlineLoadedPages.includes(index) ? src : undefined,
      })),
    [inlineLoadedPages],
  )

  const handleInlineNeedPage = React.useCallback((index: number) => {
    setInlineLoadedPages((prev) => (prev.includes(index) ? prev : [...prev, index]))
  }, [])

  const handleFileDropRefuse = React.useCallback((refused: FileDropRefusal[]) => {
    const first = refused[0]
    if (!first) return
    const name = first.file?.name ?? 'Dropped item'
    setLastDropRefusal(`${first.reason}:${name}`)
    if (first.reason === 'size') {
      setFileDropError(`${name} exceeds the 10 KB limit.`)
    } else if (first.reason === 'count') {
      setFileDropError('Only one file can be added at a time.')
    } else {
      setFileDropError(`${name} is not a CSV or PDF file.`)
    }
  }, [])

  const handleControlledSend = React.useCallback((take: VoiceTake) => {
    setVrSends((n) => n + 1)
    setVrSentDuration(Math.round(take.duration))
  }, [])

  const openViewer = (mode: 'ready' | 'loading' | 'error') => {
    setViewerZoom(1)
    setViewerRotation(0)
    setLoadedPages([])
    setViewerMode(mode)
  }

  return (
    <Column gap="xl">
      <Column gap="xs">
        <Heading level={1}>Attachments &amp; voice bench</Heading>
        <Text variant="muted" data-testid="av-telemetry">
          attCount:{attachments.length} attAction:{lastAttAction} attAttached:{lastAttachSummary} thumbNeed:{neededThumbs.length} thumbAsk:{thumbAsks} viewer:{viewerMode ?? 'closed'} vZoom:{viewerZoom} vRot:{viewerRotation} vOrig:{originalOpens} vPages:{loadedPages.length} vInlinePage:{inlineScrollPos ? `${inlineScrollPos.page}:${inlineScrollPos.fraction.toFixed(2)}` : 'none'} vInlineSync:{String(inlineSyncOn)} dropCount:{droppedFiles.length} dropLast:{droppedFiles[droppedFiles.length - 1] ?? 'none'} dropRefuse:{lastDropRefusal} txSeek:{lastTxSeek} dictStart:{dictStarts} dictStop:{dictStops} ttTrack:{ttTrack} ttTime:{ttTime} ttPlay:{String(ttPlaying)} vrStart:{vrStarts} vrStop:{vrStops} vrDiscard:{vrDiscards} vrSend:{vrSends} vrDur:{vrSentDuration} vrCtrlPlay:{String(vrCtrlPlaying)}
        </Text>
      </Column>

      {/* 1. AttachmentsSection */}
      <Column gap="md" data-testid="attachments-section">
        <Heading level={2}>Attachments</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button variant="outline" size="sm" onAction={simulateUploadError}>
            Simulate upload error
          </Button>
          <Button
            variant="outline"
            size="sm"
            onAction={() => {
              setAttachments([...INITIAL_ATTACHMENTS])
              setLastAttAction('reset')
            }}
          >
            Reset attachments
          </Button>
        </Cluster>
        <AttachmentsSection<string>
          attachments={attachments}
          onAction={handleAttachmentAction}
          onAttach={handleAttach}
          maxFileBytes={1024 * 1024}
          thumbnails={coverReady ? { 'upload-cover': COVER_THUMBNAIL } : undefined}
          thumbnailPreviews={{ 'upload-cover': COVER_PREVIEW }}
          onNeedThumbnail={(id) => {
            setThumbAsks((n) => n + 1)
            setNeededThumbs((prev) => (prev.includes(id) ? prev : [...prev, id]))
          }}
        />
      </Column>

      <Separator decorative />

      {/* 2. AttachmentMarks */}
      <Column gap="md" data-testid="attachment-marks-section">
        <Heading level={2}>Attachment marks</Heading>
        <Cluster gap="lg" align="center" wrap>
          <span data-testid="marks-single-file">
            <AttachmentMarks kinds={['file']} count={1} />
          </span>
          <span data-testid="marks-array-links">
            <AttachmentMarks attachments={[{ kind: 'link' }, { kind: 'link' }]} />
          </span>
          <span data-testid="marks-single-email">
            <AttachmentMarks kinds={['email']} count={4} />
          </span>
          <span data-testid="marks-mixed">
            <AttachmentMarks kinds={['file', 'link', 'email']} count={3} />
          </span>
          <span data-testid="marks-zero">
            <AttachmentMarks kinds={[]} count={0} />
          </span>
        </Cluster>
        <Cluster gap="sm" align="center" wrap>
          <Button
            variant="outline"
            size="sm"
            onAction={() => setLiveMarks((prev) => [...prev, { kind: 'file' }])}
          >
            Add file mark
          </Button>
          <Button
            variant="outline"
            size="sm"
            onAction={() => setLiveMarks((prev) => [...prev, { kind: 'link' }])}
          >
            Add link mark
          </Button>
          <Button variant="outline" size="sm" onAction={() => setLiveMarks([])}>
            Clear marks
          </Button>
          <span data-testid="marks-live">
            <AttachmentMarks attachments={liveMarks} />
          </span>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* 3. AttachmentViewer */}
      <Column gap="md" data-testid="attachment-viewer-section">
        <Heading level={2}>Attachment viewer</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button variant="outline" size="sm" onAction={() => openViewer('ready')}>
            Open viewer ready
          </Button>
          <Button variant="outline" size="sm" onAction={() => openViewer('loading')}>
            Open viewer loading
          </Button>
          <Button variant="outline" size="sm" onAction={() => openViewer('error')}>
            Open viewer error
          </Button>
        </Cluster>
        <AttachmentViewer
          open={viewerMode !== null}
          onOpenChange={(open) => {
            if (!open) setViewerMode(null)
          }}
          title="Quarterly report.pdf"
          status={viewerStatus}
          pages={viewerPages}
          zoom={viewerZoom}
          onZoomChange={setViewerZoom}
          rotation={viewerRotation}
          onRotationChange={setViewerRotation}
          onNeedPage={handleNeedPage}
          onOpenOriginal={() => setOriginalOpens((n) => n + 1)}
        />
        <Column gap="sm" data-testid="inline-viewer-host">
          <Cluster gap="sm" align="center" wrap>
            <Button variant="outline" size="sm" onAction={() => inlineViewerRef.current?.scrollToPage(2, 0.5)}>
              Jump inline viewer to page 3
            </Button>
            <Button variant="outline" size="sm" onAction={() => inlineViewerRef.current?.scrollToFraction(0)}>
              Jump inline viewer to top
            </Button>
          </Cluster>
          <AttachmentViewer
            ref={inlineViewerRef}
            presentation="inline"
            bounded
            title="Inline report.pdf"
            status={{ kind: 'ready' }}
            pages={inlineViewerPages}
            zoom={inlineViewerZoom}
            onZoomChange={setInlineViewerZoom}
            rotation={inlineViewerRotation}
            onRotationChange={setInlineViewerRotation}
            onNeedPage={handleInlineNeedPage}
            onScrollPositionChange={setInlineScrollPos}
            onOpenOriginal={() => setOriginalOpens((n) => n + 1)}
            tools={
              <Button
                variant="ghost"
                size="sm"
                aria-pressed={inlineSyncOn}
                onAction={() => setInlineSyncOn((prev) => !prev)}
              >
                Sync
              </Button>
            }
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 4. FileDrop */}
      <Column gap="md" data-testid="file-drop-section">
        <Heading level={2}>File drop</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={fileDropBusy}
            onAction={() => setFileDropBusy((prev) => !prev)}
          >
            Toggle drop busy
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={!fileDropMultiple}
            onAction={() => setFileDropMultiple((prev) => !prev)}
          >
            Single file only
          </Button>
          <Button
            variant="outline"
            size="sm"
            onAction={() => {
              setDroppedFiles([])
              setFileDropError(null)
              setLastDropRefusal('none')
              setFileDropBusy(false)
              setFileDropMultiple(true)
            }}
          >
            Clear drop state
          </Button>
        </Cluster>
        <FileDrop
          label="Drop statements here, or choose files"
          dropLabel="Drop files to import"
          hint="CSV or PDF, up to 10 KB"
          accept={FILE_DROP_ACCEPT}
          maxFileBytes={10 * 1024}
          multiple={fileDropMultiple}
          busy={fileDropBusy ? 'Importing statements…' : null}
          error={fileDropError}
          onFiles={(accepted) => {
            setFileDropError(null)
            setDroppedFiles((prev) => [...prev, ...accepted.map((file) => file.name)])
          }}
          onRefuse={handleFileDropRefuse}
        />
        <Text variant="note" data-testid="file-drop-accepted">
          Accepted: {droppedFiles.length > 0 ? droppedFiles.join(', ') : 'none'}
        </Text>
      </Column>

      <Separator decorative />

      {/* 5. Transcript */}
      <Column gap="md" data-testid="transcript-section">
        <Heading level={2}>Transcript</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button variant="outline" size="sm" onAction={() => setTxTime(0)}>
            Time 0:00
          </Button>
          <Button variant="outline" size="sm" onAction={() => setTxTime(6)}>
            Time 0:06
          </Button>
          <Button variant="outline" size="sm" onAction={() => setTxTime(65)}>
            Time 1:05
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={readonlyEmpty}
            onAction={() => setReadonlyEmpty((prev) => !prev)}
          >
            Toggle empty transcript
          </Button>
        </Cluster>
        <Column gap="sm" data-testid="transcript-main-host">
          <Transcript
            label="Call"
            segments={TRANSCRIPT_SEGMENTS}
            speakers={TRANSCRIPT_SPEAKERS}
            time={txTime}
            onSeek={(seconds, segment) => {
              setTxTime(seconds)
              setLastTxSeek(`${seconds}:${segment.id}`)
            }}
          />
        </Column>
        <Column gap="sm" data-testid="transcript-readonly-host">
          <Transcript
            label="Read-only notes"
            segments={readonlyEmpty ? [] : READONLY_SEGMENTS}
            speakers={TRANSCRIPT_SPEAKERS}
            empty={<Text variant="muted">No transcript yet.</Text>}
          />
        </Column>
      </Column>

      <Separator decorative />

      {/* 6. Dictation */}
      <Column gap="md" data-testid="dictation-section">
        <Heading level={2}>Dictation</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={dictBusy}
            onAction={() => setDictBusy((prev) => !prev)}
          >
            Toggle dictation busy
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={dictError}
            onAction={() => setDictError((prev) => !prev)}
          >
            Toggle dictation error
          </Button>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showFocusedDictation}
            onAction={() => setShowFocusedDictation((prev) => !prev)}
          >
            Mount focused dictation
          </Button>
          <Button
            variant="outline"
            size="sm"
            onAction={() => {
              setDictListening(false)
              setDictText('')
              setDictBusy(false)
              setDictError(false)
              setShowFocusedDictation(false)
            }}
          >
            Reset dictation
          </Button>
        </Cluster>
        <Column gap="sm" data-testid="dictation-main-host">
          <Dictation
            listening={dictListening}
            busy={dictBusy ? 'Saving' : undefined}
            onStart={() => {
              setDictStarts((n) => n + 1)
              setDictListening(true)
              setDictText('Send the invoice')
            }}
            onStop={() => {
              setDictStops((n) => n + 1)
              setDictListening(false)
            }}
            text={dictText}
            interim={dictListening ? 'to Acme' : ''}
            levels={dictListening ? DICTATION_LEVELS : undefined}
            elapsed={dictListening ? 75 : undefined}
            error={dictError ? 'The microphone stopped' : undefined}
            placeholder="Speak"
            actions={
              <Button variant="ghost" size="sm" disabled={dictText === ''} onAction={() => setDictText('')}>
                Clear
              </Button>
            }
          />
        </Column>
        {showFocusedDictation ? (
          <Column gap="sm" data-testid="dictation-autofocus-host">
            <Dictation
              autoFocus
              label="Quick dictation"
              listening={false}
              onStart={() => setDictStarts((n) => n + 1)}
              onStop={() => setDictStops((n) => n + 1)}
              text=""
              placeholder="Ready to listen"
            />
          </Column>
        ) : null}
      </Column>

      <Separator decorative />

      {/* 7. TurntablePlayer */}
      <Column gap="md" data-testid="turntable-section">
        <Heading level={2}>Turntable player</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button variant="outline" size="sm" onAction={() => turntableRef.current?.play()}>
            Turntable ref play
          </Button>
          <Button variant="outline" size="sm" onAction={() => turntableRef.current?.seek(60)}>
            Turntable ref seek 60s
          </Button>
          <Button variant="outline" size="sm" onAction={() => turntableRef.current?.pause()}>
            Turntable ref pause
          </Button>
        </Cluster>
        <Column gap="md" data-testid="turntable-main-host">
          <TurntablePlayer
            ref={turntableRef}
            tracks={TURNTABLE_TRACKS}
            onTrackChange={(index, track) => setTtTrack(`${index}:${track.id ?? ''}`)}
            onTimeChange={(sec) => setTtTime(Math.round(sec))}
            onPlayingChange={setTtPlaying}
          />
        </Column>
        <Column gap="md" data-testid="turntable-plain-host">
          <TurntablePlayer plain tracks={SINGLE_PLAIN_TRACKS} />
        </Column>
      </Column>

      <Separator decorative />

      {/* 8. VoiceRecorder (sole solid button in controlled primary recorder satisfies R3; plain inside Card satisfies R4) */}
      <Column gap="md" data-testid="voice-recorder-section">
        <Heading level={2}>Voice recorder</Heading>
        <Column gap="sm" data-testid="voice-auto-host">
          <VoiceRecorder
            label="Quick voice note"
            layout="auto"
            simulate
            onStart={() => setVrStarts((n) => n + 1)}
            onStop={() => setVrStops((n) => n + 1)}
            onDiscard={() => setVrDiscards((n) => n + 1)}
            onSend={handleControlledSend}
          />
        </Column>
        <Column gap="sm" data-testid="voice-controlled-host">
          <Cluster gap="sm" align="center" wrap>
            <Button variant="outline" size="sm" onAction={() => voiceRef.current?.play()}>
              Voice ref play
            </Button>
            <Button variant="outline" size="sm" onAction={() => voiceRef.current?.seek(12)}>
              Voice ref seek 12s
            </Button>
            <Button variant="outline" size="sm" onAction={() => voiceRef.current?.pause()}>
              Voice ref pause
            </Button>
            <Button
              variant="outline"
              size="sm"
              aria-pressed={vrCtrlBusyError}
              onAction={() => setVrCtrlBusyError((prev) => !prev)}
            >
              Toggle voice busy and error
            </Button>
          </Cluster>
          <Card pad="md">
            <VoiceRecorder
              ref={voiceRef}
              label="Voice memo"
              layout="compact"
              plain
              primary
              mode="review"
              duration={60}
              peaks={CONTROLLED_VOICE_PEAKS}
              transcript="Remember to call Marta at four."
              busy={vrCtrlBusyError ? 'Transcribing…' : undefined}
              error={vrCtrlBusyError ? 'Microphone disconnected' : undefined}
              onSend={handleControlledSend}
              onDiscard={() => setVrDiscards((n) => n + 1)}
              onPlayingChange={setVrCtrlPlaying}
            />
          </Card>
        </Column>
      </Column>

      <Separator decorative />

      {/* 9. Italian localization via WordsProvider */}
      <Column gap="md" data-testid="italian-locale-section">
        <Heading level={2}>Italian localization</Heading>
        <Cluster gap="sm" align="center" wrap>
          <Button
            variant="outline"
            size="sm"
            aria-pressed={showItalian}
            onAction={() => setShowItalian((prev) => !prev)}
          >
            Toggle Italian locale
          </Button>
        </Cluster>
        {showItalian ? (
          <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
            <Column gap="md" data-testid="italian-preview-host">
              <TurntablePlayer tracks={TURNTABLE_TRACKS} />
              <VoiceRecorder defaultMode="review" duration={10} />
              <Transcript
                label="Trascrizione"
                segments={[{ id: 'it-1', start: 0, speaker: 'ospite', text: 'Buongiorno.' }]}
                time={0}
                onSeek={() => {}}
              />
            </Column>
          </WordsProvider>
        ) : null}
      </Column>
    </Column>
  )
}
