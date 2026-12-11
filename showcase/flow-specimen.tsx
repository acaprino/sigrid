// The same source-informed screen composition renders at thumbnail and walkthrough sizes.
import * as React from 'react'
import type { Specimen, StudyInput } from './flow-responses'
import { Icon, type IconName } from '../src/primitives'
import { studyPhotos, type SpecimenStyle } from './flow-studies'

const icons: Record<string, IconName> = {
  'Travel & places': 'compass', 'Plan & write': 'notebook', 'Money': 'wallet',
  'Developer tools': 'terminal', 'Create': 'penTool', 'Read & learn': 'journal',
  'Shop & order': 'shoppingBag', 'Health & focus': 'heartPulse', 'Watch & listen': 'headphones',
}
const photos: Record<string, string> = studyPhotos

export function FlowSpecimen({ plate, style, brand, category, onChange, headingId }: {
  plate: Specimen; style: SpecimenStyle; brand: string; category: string
  onChange?: ((input: StudyInput) => void) | undefined; headingId?: string | undefined
}) {
  const { rows, kind } = plate
  const { picked = 0, checked = [], draft = rows[0]![0] } = plate.input
  const first = rows[0]!
  const group = React.useId()
  const icon = icons[category] ?? 'layers'
  const variables = { '--study-paper': style.paper, '--study-ink': style.ink, '--study-mark': style.accent } as React.CSSProperties
  let body: React.ReactNode
  switch (kind) {
    case 'photo':
      body = <figure><img alt={rows[1]?.[0]} src={photos[first[0]]} /><figcaption>{rows[1]?.join(' · ')}</figcaption></figure>
      break
    case 'bars': {
      const max = Math.max(...rows.map(([,value]) => Number(value)), 1)
      body = <div className="spec-bars">{rows.map(([label, amount]) => <div key={label}>
        <strong>{amount}</strong><div className="spec-track"><i style={{ height: Math.max(2, Number(amount) / max * 100) + '%' }} /></div><small>{label}</small>
      </div>)}</div>
      break
    }
    case 'agenda':
    case 'route':
      body = <ol className={'spec-times spec-' + kind}>{rows.map(([time, event], index) => <li key={index}><b>{time}</b><span>{event}</span></li>)}</ol>
      break
    case 'collection':
      body = <div className="spec-collection">{rows.map(([label, meta]) => <div key={label}><Icon name={icon} /><b>{label}</b><small>{meta}</small></div>)}</div>
      break
    case 'cover':
      body = <div className="spec-cover"><strong>{first[0]}</strong><span>{rows[1]?.join(' · ')}</span></div>
      break
    case 'pass':
      body = <div className="spec-ticket"><strong>{first[0]}</strong><span>{first[1]}</span><dl className="spec-dl">{rows.slice(1).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl></div>
      break
    case 'reader':
      body = <article className="spec-prose"><h4>{first[0]}</h4>{rows.slice(1).map(([line]) => <p key={line}>{line}</p>)}</article>
      break
    case 'editor':
      body = <textarea className="spec-editor" aria-label={plate.title} value={draft} onChange={event => onChange?.({ draft: event.target.value })} />
      break
    case 'code':
      body = <pre className="spec-code">{rows.map(([line]) => line).join('\n')}</pre>
      break
    case 'choice':
    case 'check':
      body = <fieldset className="spec-options" aria-label={plate.title}>{rows.map(([label], i) => <label key={label}>
        <input type={kind === 'choice' ? 'radio' : 'checkbox'} name={group} checked={kind === 'choice' ? picked === i : checked.includes(i)}
          onChange={event => onChange?.(kind === 'choice' ? { picked: i } : { checked: event.target.checked ? [...checked, i] : checked.filter(n => n !== i) })} />
        {label}</label>)}</fieldset>
      break
    case 'ledger':
    case 'list':
      body = <dl className={'spec-dl spec-' + kind}>{rows.map(([label, value], index) => <div key={index}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      break
  }
  return <section className="flow-specimen" style={variables} aria-label={brand + ' screen study'}>
    <div className="spec-brand"><Icon name={icon} /><span>{brand}</span></div>
    <h3 id={headingId} tabIndex={headingId ? -1 : undefined}>{plate.title}</h3>
    {body}
  </section>
}
