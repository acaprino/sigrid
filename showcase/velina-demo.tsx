// Distinta keeps invoice amounts, the collection total and the paid register in sync across theme previews.
import * as React from 'react'
import { ITALIAN_WORDS, WordsProvider, extendFrame, focusCurrent } from '../src/index'
import { Button, Card, Column, Grid, Heading, Icon, Page, Progress, Select, Split, Text } from '../src/primitives'
import { DescriptionList, Dialog, Empty, FormField, ItemGroup, ItemList, ItemRow, Metric, Toasts, type ToastItem } from '../src/components'
import { ThemeShell, ToolbarButton, useAppShell, type ThemePlace } from '../src/layout'
import { CommandsProvider, useInteractionUndo } from '../src/assemblies'
import { useExampleState } from './example-state'
import { useTitleLevel } from './title-level'
import type { BenchAppProps } from './theme-bench-apps'

const FRAME = extendFrame('suite', { shell: 'line', statusBar: false, measure: 'page' })
export const VELINA_PLACES = [
  { id: 'open', label: 'Da incassare', icon: 'receipt' },
  { id: 'paid', label: 'Incassate', icon: 'checkCircle' },
  { id: 'all', label: 'Registro', icon: 'notebook' },
] as const satisfies readonly ThemePlace[]

const INVOICES = [
  { id: 'FT-081', client: 'Edizioni Levante', work: 'Catalogo della mostra', due: '03 dic', amount: 3200 },
  { id: 'FT-082', client: 'Serra Alta', work: 'Servizio fotografico', due: '07 dic', amount: 1650 },
  { id: 'FT-083', client: 'Palazzo Olmi', work: 'Segnaletica', due: '10 dic', amount: 2750 },
  { id: 'FT-084', client: 'Fonderia Nord', work: 'Identità visiva', due: '15 dic', amount: 4800 },
  { id: 'FT-085', client: 'Cartiera del Lago', work: 'Campionario', due: '18 dic', amount: 2350 },
  { id: 'FT-086', client: 'Teatro Nuovo', work: 'Programma di sala', due: '21 dic', amount: 1250 },
  { id: 'FT-087', client: 'Officina Tonda', work: 'Sito web', due: '23 dic', amount: 3600 },
  { id: 'FT-088', client: 'Linea Casa', work: 'Packaging', due: '30 dic', amount: 850 },
]
type Invoice = (typeof INVOICES)[number]
const euro = new Intl.NumberFormat('it-IT', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0, useGrouping: true })
const total = (rows: Invoice[]) => rows.reduce((sum, row) => sum + row.amount, 0)
const billed = total(INVOICES)
const title = 'Incassi di dicembre'

function Summary({ outstanding, paid, action }: { outstanding: number; paid: number; action: React.ReactNode }) {
  const narrow = useAppShell().sidebar === 'drawer'
  const titleLevel = useTitleLevel()
  const received = billed - outstanding
  return (
    <>
      {!narrow && (
        <Split>
          <Heading level={titleLevel} size="page">{title}</Heading>
          {action}
        </Split>
      )}
      <Card>
        <Grid min="md" gap="xl">
          <Metric label="Da incassare" value={outstanding} format={euro.format} size="lg" variant="plain" />
          <Column gap="md">
            <Split>
              <Text variant="strong">Incassato</Text>
              <Text><Text numeric>{euro.format(received)}</Text> di <Text numeric>{euro.format(billed)}</Text></Text>
            </Split>
            <Progress aria-label="Quota incassata" value={received} max={billed} size="sm" />
            <Text variant="note"><Text numeric>{paid} / {INVOICES.length}</Text> fatture saldate</Text>
          </Column>
        </Grid>
        {narrow && action}
      </Card>
    </>
  )
}

function Register({ scheme, onToggleScheme, desktop, place = 'open', onPlaceChange, animated }: BenchAppProps) {
  const [paid, setPaid] = useExampleState('paid', ['FT-081', 'FT-082', 'FT-083'])
  const [selected, select] = React.useState<Invoice | null>(null)
  // The summary button names no invoice: the person says which one was paid.
  const [choosing, setChoosing] = React.useState(false)
  const opener = React.useRef<Invoice | null>(null)
  const listId = React.useId()
  const emptyAction = React.useRef<HTMLButtonElement>(null)
  const [notices, setNotices] = React.useState<ToastItem[]>([])
  const dismiss = (id: string) => setNotices((items) => items.filter((item) => item.id !== id))
  useInteractionUndo({
    onOffer: (entry) => setNotices([{ id: entry.id, text: entry.label, undo: { label: 'Annulla', hint: entry.hint, onClick: entry.undo } }]),
    onConsumed: (entry) => dismiss(entry.id),
  })

  const open = INVOICES.filter((row) => !paid.includes(row.id))
  const visible = place === 'all' ? INVOICES : place === 'paid' ? INVOICES.filter((row) => paid.includes(row.id)) : open
  const settled = selected !== null && paid.includes(selected.id)
  const label = place === 'all' ? 'Tutte le fatture' : place === 'paid' ? 'Fatture saldate' : 'In scadenza'
  const themeSwitch = <ToolbarButton label={scheme === 'dark' ? 'Tema chiaro' : 'Tema scuro'} icon={<Icon name={scheme === 'dark' ? 'sun' : 'moon'} />} onClick={onToggleScheme} />

  function record(id: string, received: boolean) {
    setPaid((ids) => received ? [...ids, id] : ids.filter((entry) => entry !== id))
  }

  function close() {
    select(null)
    setChoosing(false)
  }

  function restoreFocus(event: Event) {
    const row = opener.current
    opener.current = null
    if (visible.length && (!row || visible.includes(row))) return
    event.preventDefault()
    if (!focusCurrent(document.getElementById(listId))) emptyAction.current?.focus()
  }

  return (
    <ThemeShell frame={FRAME} brand={{ name: 'Distinta', mark: <Icon name="receipt" /> }}
      desktop={desktop} animated={animated} places={VELINA_PLACES} place={place} onPlaceChange={(id) => onPlaceChange?.(id)}
      pageHead={{ title, level: useTitleLevel(), end: themeSwitch }} tools={themeSwitch}
      actions={notices.length > 0 && <Toasts inline items={notices} durationMs={5000} onDismiss={dismiss} animated={animated} />}
      overlays={
        <Dialog open={selected !== null || choosing} onOpenChange={(value) => { if (!value) close() }}
          title={settled ? 'Fattura incassata' : 'Registra incasso'} animated={animated} onCloseAutoFocus={restoreFocus}
          footer={(selected || choosing) && <>
            <Button variant="ghost" onAction={close}>Chiudi</Button>
            <Button disabled={!selected} disabledReason="Scegli la fattura"
              onAction={() => { if (selected) record(selected.id, !settled); close() }}
              undo={selected ? { label: `${selected.id} ${settled ? 'riaperta' : 'incassata'}`, run: () => record(selected.id, settled) } : undefined}>
              {settled ? 'Riapri fattura' : 'Conferma incasso'}
            </Button>
          </>}>
          {(selected || choosing) && (
            <Column gap="lg">
              {selected && settled ? <Heading level={3} size="card">{selected.client}</Heading> : (
                <FormField label="Fattura">
                  <Select value={selected?.id ?? ''} placeholder="Scegli la fattura" options={open.map((row) => ({ value: row.id, label: row.client }))}
                    onValueChange={(id) => select(open.find((row) => row.id === id) ?? null)} />
                </FormField>
              )}
              {selected && (
                <DescriptionList items={[
                  { name: 'Numero', value: selected.id, code: true },
                  { name: 'Lavoro', value: selected.work },
                  { name: 'Scadenza', value: <Text numeric>{selected.due}</Text> },
                  { name: 'Importo', value: <Text numeric>{euro.format(selected.amount)}</Text> },
                ]} />
              )}
            </Column>
          )}
        </Dialog>
      }
    >
      <Page>
        <Summary outstanding={total(open)} paid={paid.length}
          action={open.length > 0 && <Button onAction={() => open.length === 1 ? select(open[0]!) : setChoosing(true)}>Registra incasso</Button>} />
        {visible.length ? (
          <ItemGroup id={listId} level={3} title={label} variant="raised" icon={<Icon name="receipt" />} flush>
            <ItemList aria-label={label} animated={animated}>
              {visible.map((row) => (
                <ItemRow key={row.id} title={row.client} wrapTitle onClick={() => { opener.current = row; select(row) }}
                  facts={[{ text: row.id, numeric: true }, { text: row.due, numeric: true },
                    ...(place === 'all' ? [{ text: paid.includes(row.id) ? 'Incassata' : 'Aperta' }] : [])]}
                  end={<Text numeric>{euro.format(row.amount)}</Text>} />
              ))}
            </ItemList>
          </ItemGroup>
        ) : (
          <Empty title={place === 'paid' ? 'Nessun incasso registrato' : 'Tutte le fatture sono saldate'}
            action={<Button ref={emptyAction} variant="outline" onAction={() => onPlaceChange?.('all')}>Apri registro</Button>} />
        )}
      </Page>
    </ThemeShell>
  )
}

export function VelinaDemo(props: BenchAppProps) {
  return (
    <WordsProvider words={ITALIAN_WORDS} locale="it-IT">
      <CommandsProvider palette={false} keysIn={props.keysIn}>
        <Register {...props} />
      </CommandsProvider>
    </WordsProvider>
  )
}
