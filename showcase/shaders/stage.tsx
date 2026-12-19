// One renderer fills the selected surface. Screen samples are illustrations, outside the exported canvas.
import { useRef, useState, type ReactNode } from 'react'
import { Button, Cluster, Column, Icon, Select, Text, ToggleGroup, ToggleGroupItem } from '../../src/primitives'

const layouts = ['Journal cover', 'Card', 'Section', 'Login', 'Onboarding'] as const
type Layout = typeof layouts[number]
const options = layouts.map((label) => ({ value: label, label }))
const surface: Record<Layout, string> = {
  'Journal cover': 'size-full',
  Card: 'w-[min(90cqw,136cqh)] aspect-[1.65] rounded-xl shadow-md',
  Section: 'w-[min(100cqw,300cqh)] aspect-[3]',
  Login: 'size-full',
  Onboarding: 'w-[min(90cqw,54cqh)] aspect-[3/5] rounded-xl shadow-md',
}

// Keep interface text on the quiet side. A faint backing also protects it on a custom photo.
function Screen({ layout, light }: { layout: Layout; light: boolean }) {
  const ink = light ? 'black' : 'white'
  const paper = light ? '#ffffff' : '#000000'
  const journal = layout === 'Journal cover'
  const phone = layout === 'Onboarding'
  const background = journal
    ? 'linear-gradient(180deg, ' + paper + 'b8, transparent 36%, transparent 42%, ' + paper + 'd9)'
    : phone ? 'linear-gradient(180deg, ' + paper + 'cc, ' + paper + '80 31%, transparent 51%, transparent 72%, ' + paper + 'b8)'
      : layout === 'Login' ? undefined : 'linear-gradient(90deg, ' + paper + 'ad, transparent 70%)'
  return (
    <div role="img" aria-label={'Fieldwork ' + layout.toLowerCase() + ' with this background'}
      className="pointer-events-none absolute inset-0 flex flex-col justify-between p-[6cqmin]"
      style={{ color: ink, background }}>
      {journal && (
        <>
          <div className="flex items-center justify-between border-b border-current/50 pb-[2cqmin]">
            <strong className="text-[max(0.875rem,5cqmin)] leading-none tracking-tight">Fieldwork</strong>
            <span className="font-mono text-[max(0.625rem,3cqmin)] tracking-wider">VOL. 02</span>
          </div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <div className="mb-[2cqmin] font-mono text-[max(0.625rem,3cqmin)] tracking-widest uppercase">Visual journal</div>
              <div className="font-serif text-[13cqmin] leading-[0.94] tracking-tight">A study<br /><em>of light</em></div>
            </div>
            <span className="font-mono text-[max(0.625rem,3cqmin)]">01 — 08</span>
          </div>
        </>
      )}
      {layout === 'Card' && (
        <>
          <div className="text-[5cqmin] font-medium">Weekly readers</div>
          <div>
            <div className="text-[18cqmin] font-medium leading-none tracking-tight">8,420</div>
            <div className="mt-[3cqmin] text-[4.5cqmin]">+12% this week</div>
          </div>
        </>
      )}
      {layout === 'Section' && (
        <div className="my-auto ps-[4cqmin]">
          <div className="font-mono text-[max(0.625rem,5cqmin)] tracking-wider uppercase">Fieldwork / Studio</div>
          <div className="mt-[3cqmin] text-[15cqmin] font-medium leading-none tracking-tight">Your projects</div>
        </div>
      )}
      {layout === 'Login' && (
        <div className="my-auto ms-[3cqmin] w-[min(70cqmin,54%)] rounded-[4cqmin] bg-paper p-[6cqmin] text-[max(0.625rem,3.8cqmin)] leading-tight text-ink shadow-md">
          <strong className="text-[5.8cqmin] tracking-tight">Sign in to Fieldwork</strong>
          <div className="mt-[5cqmin]">Email address</div>
          <div className="mt-[1.5cqmin] rounded-[1.5cqmin] border border-current/40 p-[2.4cqmin] text-ink-soft">ada@example.com</div>
          <div className="mt-[4cqmin] rounded-[1.5cqmin] bg-ink p-[2.5cqmin] text-center font-medium text-paper">Continue</div>
        </div>
      )}
      {phone && (
        <>
          <div>
            <strong className="text-[7cqmin] tracking-tight">Fieldwork</strong>
            <div className="mt-[15cqmin] text-[11cqmin] font-medium leading-none tracking-tight">Make space<br />for ideas.</div>
          </div>
          <div className="flex items-center justify-between text-[5.5cqmin]">
            <span className="font-mono">01 / 03</span>
            <span className="rounded-full px-[6cqmin] py-[3cqmin] font-medium" style={{ background: ink, color: paper }}>Next</span>
          </div>
        </>
      )}
    </div>
  )
}

export function Stage({ children, original, screen, onScreen, light = false }: {
  children: ReactNode; original?: string; light?: boolean; screen: boolean; onScreen: (value: boolean) => void
}) {
  const frame = useRef<HTMLDivElement>(null)
  const [before, setBefore] = useState(false)
  const [error, setError] = useState(false)
  const [layout, setLayout] = useState<Layout>('Journal cover')
  const comparing = original && before && !screen
  const portrait = screen && layout === 'Onboarding'
  return (
    <Column gap="md">
      <div
        ref={frame}
        data-portrait={portrait || undefined}
        className="relative isolate grid aspect-video max-h-[34svh] w-full place-items-center overflow-hidden rounded-lg bg-paper-2 [container-type:size] data-portrait:aspect-square data-portrait:max-h-[54svh] @3xl/showcase:min-h-80 @3xl/showcase:max-h-[52svh] [&:fullscreen]:max-h-none [&:fullscreen]:rounded-none"
      >
        <div className={'relative isolate overflow-hidden [container-type:size] ' + (screen ? surface[layout] : 'size-full')}>
          {children}
          {comparing && <img alt="Original" src={original} className="absolute inset-0 size-full object-cover" />}
          {screen && <Screen layout={layout} light={light} />}
        </div>
        <Button
          aria-label="Exit full screen" variant="outline" glass="dark" size="icon"
          className="absolute end-3 top-3 hidden [*:fullscreen>&]:inline-flex"
          onAction={() => document.exitFullscreen()}
        ><Icon name="windowRestore" /></Button>
      </div>
      <Cluster justify="between" gap="sm">
        <ToggleGroup aria-label="Preview mode" value={comparing ? 'original' : screen ? 'screen' : 'artwork'}
          onValueChange={(mode) => { setBefore(mode === 'original'); onScreen(mode === 'screen') }}>
          {original && <ToggleGroupItem value="original">Original</ToggleGroupItem>}
          <ToggleGroupItem value="artwork">Artwork</ToggleGroupItem>
          <ToggleGroupItem value="screen">Screen</ToggleGroupItem>
        </ToggleGroup>
        <Cluster gap="sm">
          {screen && (
            <Select aria-label="Screen layout" className="w-40" value={layout} options={options}
              onValueChange={(value) => setLayout(layouts.find((item) => item === value) ?? layouts[0])} />
          )}
          {document.fullscreenEnabled && (
            <Button variant="ghost" size="icon" aria-label="Full screen" onAction={async () => {
              setError(false)
              try { await frame.current?.requestFullscreen() } catch { setError(true) }
            }}><Icon name="windowMaximize" /></Button>
          )}
        </Cluster>
      </Cluster>
      {error && <Text role="alert">This browser could not open full screen.</Text>}
    </Column>
  )
}
