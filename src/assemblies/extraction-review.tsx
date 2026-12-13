// Verify extracted fields individually. Only a fully verified set can be copied as JSON.
import { sameItems, sameSource, useDocumentSnapshot, useReviewState } from './document-state'
import { useWords } from '../words'
import { distinctDocumentIds } from '../components/cited-answer'
import { CopyButton } from '../components/copy-button'
import { ExtractionField, type ExtractedField, type ExtractedValue } from '../components/extraction-field'

export type ExtractionReviewProps = {
  fields: readonly ExtractedField[]
  revision?: string | number
  /** Corrected values and verification flags by field id. Missing entries use the extracted value. */
  value?: Readonly<Record<string, ExtractedValue>>
  onChange?: (values: Readonly<Record<string, ExtractedValue>>) => void
}

export function ExtractionReview({ fields, revision, value, onChange }: ExtractionReviewProps) {
  const words = useWords().aiDocuments
  const snapshot = useDocumentSnapshot({ fields, revision }, (a, b) =>
    Object.is(a.revision, b.revision) && sameItems(a.fields, b.fields, (x, y) =>
      x.id === y.id && x.label === y.label && x.value === y.value && Object.is(x.confidence, y.confidence) && sameSource(x.source, y.source)))
  const [stored, setValues] = useReviewState<Readonly<Record<string, ExtractedValue>>>(snapshot, () => ({}), value)
  const values = Object.fromEntries(fields.map(field => {
    const saved = Object.prototype.hasOwnProperty.call(stored, field.id) ? stored[field.id] : undefined
    return [field.id, saved ?? { value: field.value, verified: false }]
  }))
  if (!distinctDocumentIds(fields)) return <p role="alert" className="text-sm text-destructive">{words.unique}</p>
  const checked = Object.values(values).filter(item => item.verified && item.value.trim()).length
  const ready = checked > 0 && checked === fields.length
  return (
    <div data-slot="extraction-review" className="min-w-0 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span role="status" className="tabular-nums">{words.checked} · <bdi dir="ltr">{checked} / {fields.length}</bdi></span>
        <CopyButton size="sm" label="JSON" showLabel disabled={!ready} value={ready ? JSON.stringify(
          Object.fromEntries(fields.map(({ id }) => [id, values[id]!.value])), null, 2) : ''} />
      </div>
      <div className="divide-y divide-line">
        {fields.map(field => (
          <div key={field.id} className="py-3">
            <ExtractionField field={field} value={values[field.id]!} onValueChange={value => {
              const next = { ...values, [field.id]: value }
              setValues(next)
              onChange?.(next)
            }} />
          </div>
        ))}
      </div>
    </div>
  )
}
