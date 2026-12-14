// Voice and audio: a voice recorder, a turntable player, a record player, a recording with its transcript, dictation and the wave on its own.
// The samples are made in the page, so the showcase carries no audio files.
import * as React from 'react'
import { Dictation, TurntablePlayer, VoiceRecorder, useDictation, useVoiceRecorder, type TurntableTrack, type VoiceTake } from '../src/assemblies'
import { CopyButton, AudioPlayer, Transcript, type AudioPlayerHandle, type TranscriptSegment, type TranscriptSpeaker } from '../src/components'
import { Button, Card, LevelMeter, Separator, Text, Waveform } from '../src/primitives'
import { formatClock } from '../src/internal/clock-time'
import { Cell, Row, Section } from './parts'

const SPEAKERS: readonly TranscriptSpeaker[] = [
  { id: 'maya', name: 'Maya' },
  { id: 'atlas', name: 'Atlas' },
]

const CALL: readonly TranscriptSegment[] = [
  { id: 's1', start: 0, speaker: 'maya', text: 'Hi, I was charged twice for the renewal this month.' },
  { id: 's2', start: 4, speaker: 'atlas', text: 'Let me look at the account. One moment.' },
  { id: 's3', start: 7, speaker: 'atlas', text: 'I see it: the renewal ran before the switch to the yearly plan was applied.' },
  { id: 's4', start: 12, speaker: 'maya', text: 'So one of the two is a mistake?' },
  { id: 's5', start: 15, speaker: 'atlas', text: 'Yes. I have refunded the monthly charge; it reaches your card in three to five days.' },
  { id: 's6', start: 21, speaker: 'maya', text: 'Thanks. I think April was charged twice too.' },
  { id: 's7', start: 25, speaker: 'atlas', text: 'April shows one charge and one pending hold, which was released on the fourth.' },
  { id: 's8', start: 31, speaker: 'maya', text: 'Good. That is all I needed.' },
]
const CALL_SECONDS = 34
const SAMPLE_RATE = 8000

/** A WAV of the sample call: a tone per speaker while they talk, loud and soft as syllables are, silence between. */
function sampleCall(): Blob {
  const rate = SAMPLE_RATE
  const samples = new Int16Array(rate * CALL_SECONDS)
  CALL.forEach((segment, at) => {
    const until = (CALL[at + 1]?.start ?? CALL_SECONDS) - 0.6
    const pitch = segment.speaker === 'maya' ? 220 : 150
    for (let i = Math.floor(segment.start * rate); i < until * rate; i++) {
      const t = i / rate
      // Syllables: a slow swell, never the same twice in a passage.
      const swell = Math.abs(Math.sin(t * 9.1 + at)) * (0.55 + 0.45 * Math.sin(t * 2.3 + at * 1.7))
      samples[i] = Math.round(Math.sin(2 * Math.PI * pitch * t) * swell * 9000)
    }
  })
  return sampleWav(samples)
}

function sampleWav(samples: Int16Array<ArrayBuffer>): Blob {
  const header = new DataView(new ArrayBuffer(44))
  const ascii = (at: number, text: string) => [...text].forEach((letter, i) => header.setUint8(at + i, letter.charCodeAt(0)))
  ascii(0, 'RIFF')
  header.setUint32(4, 36 + samples.byteLength, true)
  ascii(8, 'WAVEfmt ')
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true)
  header.setUint16(22, 1, true)
  header.setUint32(24, SAMPLE_RATE, true)
  header.setUint32(28, SAMPLE_RATE * 2, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  ascii(36, 'data')
  header.setUint32(40, samples.byteLength, true)
  return new Blob([header, samples], { type: 'audio/wav' })
}

const RECORD_SECONDS = 16

/** A short melody with a soft attack and a plucked tail. */
function sampleMelody(notes: readonly number[]): Blob {
  const samples = new Int16Array(SAMPLE_RATE * notes.length)
  notes.forEach((note, second) => {
    const pitch = 440 * 2 ** ((note - 69) / 12)
    for (let i = 0; i < SAMPLE_RATE; i++) {
      const time = i / SAMPLE_RATE
      const phase = 2 * Math.PI * pitch * time
      const envelope = Math.min(1, time * 120) * (1 - time) ** 3
      samples[second * SAMPLE_RATE + i] = Math.round((Math.sin(phase) + 0.2 * Math.sin(2 * phase)) * envelope * 5400)
    }
  })
  return sampleWav(samples)
}

function sampleRecord(): Blob {
  return sampleMelody([60, 67, 69, 64, 62, 65, 69, 65, 59, 67, 71, 62, 60, 67, 64, 60])
}

const TURNTABLE_SETS = [
  { id: 'low-tide', title: 'Low Tide', artist: 'Pale Harbor', artwork: 0 as const, notes: [60, 64, 67, 71, 69, 64, 62, 67, 65, 69, 67, 64, 62, 65, 64, 60] },
  { id: 'static-bloom', title: 'Static Bloom', artist: 'Juniper Wire', artwork: 1 as const, notes: [62, 65, 69, 72, 71, 69, 67, 65, 64, 67, 69, 65, 62, 64, 62, 57] },
  { id: 'night-signal', title: 'Night Signal', artist: 'The Quiet Hours', artwork: 2 as const, notes: [57, 60, 64, 67, 69, 67, 64, 60, 59, 62, 67, 64, 60, 62, 59, 57] },
] as const

function useSample(make: () => Blob): string | null {
  const [src, setSrc] = React.useState<string | null>(null)
  React.useEffect(() => {
    const url = URL.createObjectURL(make())
    setSrc(url)
    return () => URL.revokeObjectURL(url)
  }, [make])
  return src
}

function TurntableDemo({ animated }: { animated: boolean }) {
  const [tracks, setTracks] = React.useState<readonly TurntableTrack[]>([])
  React.useEffect(() => {
    const urls = TURNTABLE_SETS.map((item) => URL.createObjectURL(sampleMelody(item.notes)))
    setTracks(
      TURNTABLE_SETS.map((item, i) => ({
        id: item.id,
        src: urls[i],
        title: item.title,
        artist: item.artist,
        duration: item.notes.length,
        artwork: item.artwork,
      })),
    )
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])
  return tracks.length === 0 ? null : <TurntablePlayer tracks={tracks} animated={animated} />
}

function RecordDemo({ animated }: { animated: boolean }) {
  const src = useSample(sampleRecord)
  return src === null ? null : (
    <AudioPlayer variant="record" src={src} label="Window Seat" title="Window Seat" subtitle="Sigrid Sessions" duration={RECORD_SECONDS} animated={animated} />
  )
}

/** A recording and its transcript: the player says where it is, a stamp sends it there. */
function Recording({ animated }: { animated: boolean }) {
  const src = useSample(sampleCall)
  const [time, setTime] = React.useState(0)
  const player = React.useRef<AudioPlayerHandle>(null)
  return (
    <div className="w-full">
      <div className="max-w-xl">
      {/* One card for the whole session: the player without a surface of its own, a hairline, the transcript. */}
      <Card pad="lg" gap="md">
        {src === null ? null : <AudioPlayer plain ref={player} src={src} label="Call about the renewal" title="Call about the renewal" subtitle="Maya and Atlas · 12 May" duration={CALL_SECONDS} onTimeChange={setTime} animated={animated} />}
        <Separator />
        <div className="flex h-72 min-h-0 flex-col">
          <Transcript label="Transcript of the call" segments={CALL} speakers={SPEAKERS} time={time} onSeek={(seconds) => player.current?.seek(seconds, true)} />
        </div>
      </Card>
      </div>
    </div>
  )
}

/** A player alone, without a heading: the card of a voice note. */
function VoiceNote({ animated }: { animated: boolean }) {
  const src = useSample(sampleCall)
  return src === null ? null : <AudioPlayer src={src} label="Voice note" duration={CALL_SECONDS} animated={animated} />
}

/** The browser's own microphone and speech recognition. */
function LiveDictation({ animated }: { animated: boolean }) {
  const dictation = useDictation()
  return (
    <div className="w-full">
      <div className="max-w-xl">
      <Dictation
        {...dictation}
        animated={animated}
        placeholder={dictation.supported.speech ? 'Press the microphone and speak' : 'Press the microphone: this browser shows the voice, and an app adds its own transcription'}
        actions={
          <>
            <CopyButton variant="ghost" size="icon-sm" value={dictation.text} disabled={dictation.text === ''} />
            <Button variant="ghost" size="sm" disabled={dictation.text === ''} onClick={dictation.reset}>
              Clear
            </Button>
          </>
        }
      />
      </div>
    </div>
  )
}

const SAMPLE_WORDS = 'Remind me to send the invoice to Acme on Friday, and book the room for the review next week.'.split(' ')

/** The same field driven by a sample voice: what an app with its own transcription passes. */
function SampleDictation({ animated }: { animated: boolean }) {
  const [listening, setListening] = React.useState(false)
  const [levels, setLevels] = React.useState<number[]>([])
  const [said, setSaid] = React.useState(0)
  const [ticks, setTicks] = React.useState(0)
  // After the stop the sample app «saves» the words for a moment, as one with a transcription on a server would.
  const [saving, setSaving] = React.useState(false)
  const saved = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  React.useEffect(() => () => {
    if (saved.current !== null) clearTimeout(saved.current)
  }, [])
  React.useEffect(() => {
    if (!listening) return
    const timer = setInterval(() => {
      setTicks((n) => {
        const next = n + 1
        // A level a tenth of a second, a word every four; the voice rests between phrases.
        const speaking = Math.floor(next / 4) < SAMPLE_WORDS.length
        setLevels((all) => [...all.slice(-95), speaking ? Math.abs(Math.sin(next * 0.9)) * (0.4 + 0.6 * Math.abs(Math.sin(next * 0.23))) : 0])
        if (next % 4 === 0) setSaid((words) => Math.min(SAMPLE_WORDS.length, words + 1))
        return next
      })
    }, 100)
    return () => clearInterval(timer)
  }, [listening])
  // The last two words are still being heard; the ones before them have settled.
  const settled = listening ? Math.max(0, said - 2) : said
  return (
    <div className="w-full">
      <div className="max-w-xl">
      <Dictation
        listening={listening}
        onStart={() => {
          setLevels([])
          setSaid(0)
          setTicks(0)
          setListening(true)
        }}
        busy={saving ? 'Saving…' : undefined}
        onStop={() => {
          setListening(false)
          setSaving(true)
          saved.current = setTimeout(() => setSaving(false), 1500)
        }}
        text={SAMPLE_WORDS.slice(0, settled).join(' ')}
        interim={SAMPLE_WORDS.slice(settled, said).join(' ')}
        levels={levels}
        elapsed={Math.floor(ticks / 10)}
        label="Voice memo"
        placeholder="Press the microphone to hear the sample"
        animated={animated}
      />
      </div>
    </div>
  )
}

/** Interactive VoiceRecorder with simulated speech levels: adapts automatically from stacked (desktop) to compact (mobile). */
function VoiceRecorderDemo({ animated }: { animated: boolean }) {
  const [lastSent, setLastSent] = React.useState<VoiceTake | null>(null)
  return (
    <div className="w-full">
      <div className="flex max-w-md flex-col gap-2">
        <VoiceRecorder
          label="Quick voice note"
          simulate
          animated={animated}
          onSend={(take) => setLastSent(take)}
        />
        {lastSent ? (
          <Text variant="caption">
            Sent take ({formatClock(lastSent.duration > 0 && lastSent.duration < 1 ? 1 : lastSent.duration)})
          </Text>
        ) : null}
      </div>
    </div>
  )
}

/** Compact mobile-bar VoiceRecorder wired to the browser microphone via `useVoiceRecorder`. */
function LiveVoiceRecorderDemo({ animated }: { animated: boolean }) {
  const [sentNote, setSentNote] = React.useState<string | null>(null)
  const recorder = useVoiceRecorder({
    onSend: (take) => {
      const kb = take.blob ? `${Math.max(1, Math.round(take.blob.size / 1024))} KB` : 'no audio blob'
      setSentNote(`Recorded ${formatClock(take.duration > 0 && take.duration < 1 ? 1 : take.duration)} (${kb})`)
    },
  })
  return (
    <div className="w-full">
      <div className="flex max-w-sm flex-col gap-2">
        <VoiceRecorder
          {...recorder}
          label="Microphone voice note"
          layout="compact"
          animated={animated}
        />
        {sentNote ? (
          <Text variant="caption">
            {sentNote}
          </Text>
        ) : null}
      </div>
    </div>
  )
}

const WAVE = Array.from({ length: 120 }, (_, at) => (at % 30 > 22 ? 0 : Math.abs(Math.sin(at * 0.7)) * (0.35 + 0.65 * Math.abs(Math.sin(at * 0.13)))))

export function AudioPlayback({ animated }: { animated: boolean }) {
  return (
    <Section id="audio-player" title="AudioPlayer and Transcript" unframed note="Select a passage to hear it. The transcript highlights the current speaker and follows playback.">
      <Row label="AudioPlayer record variant">
        <div className="w-full">
          <div className="max-w-xs">
            <RecordDemo animated={animated} />
          </div>
        </div>
      </Row>
      <Row label="a recording and its transcript">
        <Recording animated={animated} />
      </Row>
      <Row label="AudioPlayer on its own: a voice note">
        <div className="w-full">
          <div className="max-w-sm">
            <VoiceNote animated={animated} />
          </div>
        </div>
      </Row>
    </Section>
  )
}

export function Voice({ animated }: { animated: boolean }) {
  return (
    <Section id="voice" title="VoiceRecorder, TurntablePlayer and Dictation" unframed note="Record and review a take before sending it, move through a playlist or dictate text. The recorder switches to compact controls on narrow screens.">
      <Row label="VoiceRecorder: capture, playback and send (auto responsive)">
        <VoiceRecorderDemo animated={animated} />
      </Row>
      <Row label="VoiceRecorder with useVoiceRecorder: compact mobile bar">
        <LiveVoiceRecorderDemo animated={animated} />
      </Row>
      <Row label="TurntablePlayer: spinning vinyl card">
        <div className="w-full">
          <div className="max-w-sm">
            <TurntableDemo animated={animated} />
          </div>
        </div>
      </Row>
      <Row label="Dictation with useDictation: the browser's microphone">
        <LiveDictation animated={animated} />
      </Row>
      <Row label="Dictation from the app's own data (a sample voice)">
        <SampleDictation animated={animated} />
      </Row>
      <Row label="Waveform">
        <Cell label="a recording, a third played" className="w-full max-w-64">
          <Waveform peaks={WAVE} label="Recording, a third played" progress={0.33} />
        </Cell>
        <Cell label="neutral, only to look at" className="w-full max-w-64">
          <Waveform peaks={WAVE} label="Recording" tone="neutral" />
        </Cell>
        <Cell label="large, in a colour of its own" className="w-full max-w-64">
          <Waveform peaks={WAVE} label="Recording in violet" size="lg" color="violet" />
        </Cell>
      </Row>
      <Row label="LevelMeter">
        <Cell label="quiet room">
          <LevelMeter levels={[0.08, 0.12, 0.15, 0.1, 0.08, 0.12]} label="Microphone level, quiet" animated={animated} />
        </Cell>
        <Cell label="speaking">
          <LevelMeter levels={[0.25, 0.48, 0.72, 0.64, 0.85, 0.52, 0.36]} label="Microphone level, speaking" animated={animated} />
        </Cell>
        <Cell label="custom colour (emerald)">
          <LevelMeter levels={[0.35, 0.6, 0.8, 0.92, 0.7, 0.45]} label="Monitor level" color="emerald" animated={animated} />
        </Cell>
      </Row>
    </Section>
  )
}
