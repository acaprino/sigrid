// Preview, not part of the showcase: the steps and actions of a Daodan analysis on Sigrid's `TraceWaterfall`, while it
// runs and once it ended. The figures are invented, in the shape `plan.current` gives (steps, actions, states).
import './showcase.css'
import { useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { applyThemePreset, ITALIAN_WORDS, MotionProvider, WordsProvider, type ThemeScheme } from '../src'
import { CommandsProvider, TraceWaterfall, type TraceSpan } from '../src/assemblies'
import { AppShell } from '../src/layout'
import { Button, Column, Heading, Icon, Split, Text, ToggleGroup, ToggleGroupItem, type IconName } from '../src/primitives'
import { shellPreset } from '../shell/preset'

const PRESET = shellPreset({ id: 'daodan', name: 'Daodan' }, { accent: '#006398' })
const s = (seconds: number) => seconds * 1000
type View = 'live' | 'done'

const icon = (name: IconName) => <Icon name={name} className="size-3.5" />
const step = (id: string, name: string, glyph: IconName, rest: Partial<TraceSpan> & Pick<TraceSpan, 'status' | 'start'>): TraceSpan =>
  ({ id, name, kind: 'subagent', kindLabel: 'Passo', icon: icon(glyph), ...rest })
const action = (id: string, name: string, detail: string, rest: Partial<TraceSpan> & Pick<TraceSpan, 'status' | 'start'>): TraceSpan =>
  ({ id, name, detail, kind: 'tool', kindLabel: 'Azione', ...rest })

// The first five steps are the same in both views.
const HEAD: TraceSpan[] = [
  step('list_files', 'Elenco dei file', 'folder', { status: 'done', start: 0, end: s(4), detail: '1.284 file' }),
  step('read_code', 'Lettura del codice', 'code', { status: 'done', start: s(4), end: s(42), children: [
    action('read_code:java', 'Lettura: java', '212 file', { status: 'done', start: s(4), end: s(23) }),
    action('read_code:python', 'Lettura: python', '148 file', { status: 'done', start: s(23), end: s(36) }),
    action('read_code:file-level', 'Lettura: altri file', '924 file', { status: 'done', start: s(36), end: s(42) }),
  ] }),
  step('recognize_stack', 'Tecnologie', 'package', { status: 'done', start: s(42), end: s(54), detail: '44 tecnologie' }),
  step('find_modules', 'Moduli', 'structure', { status: 'skipped', start: 0, statusLabel: 'Già aggiornata', detail: '12 moduli' }),
]

const LIVE: TraceSpan = {
  id: 'run', name: 'Analisi', kind: 'agent', kindLabel: 'Analisi', status: 'running', start: 0, input: 'bank-of-anthos · main · a175c46',
  children: [
    ...HEAD,
    step('link_calls', 'Chiamate', 'link', { status: 'running', start: s(54), children: [
      action('link_calls:stylesheet', 'Chiamate: stylesheet', 'stylesheet', { status: 'done', start: s(54), end: s(72) }),
      action('link_calls:scip-python', 'Chiamate: python', 'scip-python 0.6.8', { status: 'done', start: s(72), end: s(317) }),
      action('link_calls:scip-java', 'Chiamate: java', 'scip-java · 61%', { status: 'running', start: s(317) }),
    ] }),
    step('find_entry_points', 'Punti di ingresso', 'gateway', { status: 'pending', start: 0 }),
    step('run_and_observe', 'Esecuzione', 'terminal', { status: 'pending', start: 0, children: [
      action('run_and_observe:python', 'Test: python', 'pytest', { status: 'pending', start: 0 }),
      action('run_and_observe:jvm', 'Test: java', 'mvn', { status: 'pending', start: 0 }),
      action('run_and_observe:app', 'App: src/frontend', 'gunicorn', { status: 'pending', start: 0 }),
    ] }),
    step('assemble_graph', 'Grafo finale', 'graph', { status: 'pending', start: 0 }),
    step('check_dependencies', 'Sicurezza dipendenze', 'security', { status: 'pending', start: 0 }),
  ],
}

const DONE: TraceSpan = {
  id: 'run', name: 'Analisi', kind: 'agent', kindLabel: 'Analisi', status: 'done', start: 0, end: s(1672), input: 'bank-of-anthos · main · a175c46',
  children: [
    ...HEAD,
    step('link_calls', 'Chiamate', 'link', { status: 'done', start: s(54), end: s(905), children: [
      action('link_calls:stylesheet', 'Chiamate: stylesheet', 'stylesheet', { status: 'done', start: s(54), end: s(72) }),
      action('link_calls:scip-python', 'Chiamate: python', 'scip-python 0.6.8', { status: 'done', start: s(72), end: s(317) }),
      action('link_calls:scip-java', 'Chiamate: java', 'scip-java', { status: 'done', start: s(317), end: s(905) }),
    ] }),
    step('find_entry_points', 'Punti di ingresso', 'gateway', { status: 'done', start: s(905), end: s(931), detail: '37 rotte' }),
    step('run_and_observe', 'Esecuzione', 'terminal', { status: 'done', start: s(931), end: s(1614), children: [
      action('run_and_observe:python', 'Test: python', 'pytest', { status: 'failed', start: s(931), end: s(1012),
        error: 'sqlalchemy==1.4.54 non si installa: nessuna wheel utilizzabile. Rimedio: scegli un altro comando di test o aggiorna il vincolo.' }),
      action('run_and_observe:jvm', 'Test: java', 'mvn', { status: 'done', start: s(1012), end: s(1438) }),
      action('run_and_observe:stages', 'Stadi: Dockerfile', 'BuildKit', { status: 'skipped', start: 0, statusLabel: 'Non possibile' }),
      action('run_and_observe:app', 'App: src/frontend', 'gunicorn', { status: 'done', start: s(1438), end: s(1614) }),
    ] }),
    step('assemble_graph', 'Grafo finale', 'graph', { status: 'done', start: s(1614), end: s(1655) }),
    step('check_dependencies', 'Sicurezza dipendenze', 'security', { status: 'done', start: s(1655), end: s(1672), detail: '3 segnalazioni' }),
  ],
}

function Preview() {
  const query = new URLSearchParams(location.search)
  const [view, setView] = useState<View>(() => (query.get('view') === 'done' ? 'done' : 'live'))
  const [scheme, setScheme] = useState<ThemeScheme>(() => (query.get('scheme') === 'dark' ? 'dark' : 'light'))
  useLayoutEffect(() => { applyThemePreset(document.documentElement, PRESET, { scheme }) }, [scheme])
  return (
    <AppShell contentLabel="Tempi dell'analisi">
      <Column gap="lg" pad="lg">
        <Split>
          <Column gap="xs">
            <Heading level={1} size="page">Tempi dell’analisi</Heading>
            <Text variant="note">Anteprima con cifre inventate: dove va il tempo, passo per passo.</Text>
          </Column>
          <Button variant="ghost" size="icon" aria-label={scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro'} onClick={() => setScheme(scheme === 'dark' ? 'light' : 'dark')}>
            <Icon name={scheme === 'dark' ? 'sun' : 'moon'} />
          </Button>
        </Split>
        <ToggleGroup aria-label="Momento dell'analisi" value={view} onValueChange={setView}>
          <ToggleGroupItem value="live">In corso</ToggleGroupItem>
          <ToggleGroupItem value="done">Analisi finita</ToggleGroupItem>
        </ToggleGroup>
        {view === 'live'
          ? <TraceWaterfall key="live" title="Tempi" root={LIVE} now={s(522)} minRange={s(600)} />
          : <TraceWaterfall key="done" title="Tempi" root={DONE} minRange={s(600)} />}
        <Text variant="note">Premi una riga per i dettagli. La freccia accanto a un passo ne apre o chiude le azioni.</Text>
      </Column>
    </AppShell>
  )
}

createRoot(document.getElementById('root')!).render(
  <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
    <MotionProvider animated>
      <CommandsProvider palette={false}>
        <Preview />
      </CommandsProvider>
    </MotionProvider>
  </WordsProvider>,
)
