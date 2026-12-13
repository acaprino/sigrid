// The search is a draft until the user starts a scan. The footer stays put while fields scroll.
import { Badge, Button, Cluster, Column, Heading, Icon, Input, Select, Separator, Slider, Split, Switch, Text, ToggleGroup, ToggleGroupItem, Tooltip } from '../../src/primitives'
import { FormField } from '../../src/components'
import { Panel } from '../../src/layout'
import { categories, initial, position, type Query } from './scan'

const number = new Intl.NumberFormat('it-IT', { maximumFractionDigits: 2 })

export function Configuration({ draft, patch, running, paused, onStart, onPause, onCancel }: {
  draft: Query
  patch: (p: Partial<Query>) => void
  running: boolean
  paused: boolean
  onStart: () => void
  onPause: () => void
  onCancel: () => void
}) {
  const pos = position(draft.centre)
  const title = running ? paused ? 'Riprendi' : 'Pausa' : 'Avvia scansione'
  return (
    <Panel title="Nuova scansione" className="[container-type:size]" hideHeader footer={
      <div className="flex w-full flex-col gap-3 py-2">
        <Split>
          <Text variant="caption">Area</Text>
          <Text variant="note" numeric>{number.format(4 * draft.radius ** 2)} km² · {draft.side ** 2} celle</Text>
        </Split>
        <div className="flex gap-2">
          {running && <Button variant="outline" aria-label="Annulla scansione" size="icon-lg" onAction={onCancel}><Icon name="stop" /></Button>}
          <Button size="lg" className="flex-1" onAction={running ? onPause : onStart}>
            <Icon name={running && !paused ? 'pause' : 'play'} />{title}
          </Button>
        </div>
      </div>
    }>
      <div className="flex flex-col gap-6 px-4 pt-6 pb-4 [@container(height<820px)]:gap-3 [@container(height<820px)]:py-3">
        <Column gap="sm">
          <Split>
            <Heading level={2} size="section">
              <span className="[@container(width<280px)]:hidden">Nuova scansione</span>
              <span className="[@container(width>=280px)]:hidden">Scansione</span>
            </Heading>
            <Tooltip label="Ripristina parametri">
              <Button size="icon-xs" variant="ghost" aria-label="Ripristina parametri" disabled={running} onAction={() => patch(initial)}><Icon name="refresh" /></Button>
            </Tooltip>
          </Split>
          <div className="[@container(width<300px)]:hidden"><Text variant="muted">Scegli cosa cercare e sposta il segnaposto sulla mappa.</Text></div>
        </Column>
        <Column gap="md">
          <FormField label="Categoria">
            <Select value={draft.category} options={categories} disabled={running}
              renderMark={category => <Icon name={category.icon} />}
              onValueChange={category => patch({ category, title: category + ' a Barcellona' })} />
          </FormField>
          <FormField label="Nome scansione">
            <Input placeholder="Nome della ricerca" maxLength={54} value={draft.title} disabled={running}
              onChange={event => patch({ title: event.target.value })} />
          </FormField>
        </Column>
        <Separator />
        <Column gap="md">
          <Heading size="small" icon={<Icon name="location" />}>Area sulla mappa</Heading>
          <div className="grid grid-cols-2 gap-3">
            <FormField label="Latitudine"><Input value={pos.lat} readOnly mono className="[@container(width<280px)]:px-1" /></FormField>
            <FormField label="Longitudine"><Input value={pos.lon} readOnly mono className="[@container(width<280px)]:px-1" /></FormField>
          </div>
          <Column gap="sm">
            <Split>
              <Text variant="strong">Raggio</Text>
              <Badge variant="secondary">{number.format(draft.radius)} km</Badge>
            </Split>
            <Slider aria-label="Raggio in chilometri" value={draft.radius} min={0.25} max={2} step={0.25} disabled={running}
              onValueChange={radius => patch({ radius })} />
          </Column>
          <Column gap="sm">
            <Text variant="strong">Griglia</Text>
            <ToggleGroup aria-label="Griglia di scansione" fill value={String(draft.side)}
              onValueChange={n => patch({ side: Number(n) })}>
              {[4, 6, 8].map(n => <ToggleGroupItem key={n} value={String(n)} disabled={running}>{n} × {n}</ToggleGroupItem>)}
            </ToggleGroup>
          </Column>
        </Column>
        <Separator />
        <Column gap="md">
          <Heading size="small" icon={<Icon name="sliders" />}>Filtri</Heading>
          <Split>
            <Cluster><Icon name="mail" className="text-ink-mute [@container(width<265px)]:hidden" /><Text>Solo con email</Text></Cluster>
            <Switch aria-label="Solo con email" checked={draft.emailOnly} onCheckedChange={emailOnly => patch({ emailOnly })} disabled={running} />
          </Split>
          <Split>
            <Cluster><Icon name="globe" className="text-ink-mute [@container(width<265px)]:hidden" /><Text>Solo con sito web</Text></Cluster>
            <Switch aria-label="Solo con sito web" checked={draft.websiteOnly} onCheckedChange={websiteOnly => patch({ websiteOnly })} disabled={running} />
          </Split>
        </Column>
      </div>
    </Panel>
  )
}
