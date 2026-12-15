// Correct one extracted value against its evidence. A correction always clears the previous verification.
import { useLocale, useWords } from '../words'
import { SwapLabel } from '../internal/swap-label'
import { Input } from '../primitives/input'
import { Checkbox } from '../primitives/checkbox'
import { FormField } from './form-field'
import { Citation, type DocumentSource } from './cited-answer'

export type ExtractedValue = { value: string; verified: boolean }
export type ExtractedField = {
  id: string
  label: string
  value: string
  /** Original extraction confidence between 0 and 1, hidden once the value is corrected. */
  confidence?: number
  source?: DocumentSource
}
export type ExtractionFieldProps = {
  field: ExtractedField
  value: ExtractedValue
  onValueChange: (value: ExtractedValue) => void
}

export function ExtractionField({ field, value, onValueChange }: ExtractionFieldProps) {
  const words = useWords().aiDocuments
  const locale = useLocale()
  const { confidence, source } = field
  return (
    <div data-slot="extraction-field" className="flex min-w-0 flex-col gap-2 text-sm wrap-anywhere">
      <FormField label={field.label}>
        <Input value={value.value} onChange={event => onValueChange({ value: event.target.value, verified: false })} />
      </FormField>
      {/* The check goes below only when the widest of the citation and the confidence no longer fits beside it. */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex min-w-min flex-1 flex-wrap items-center gap-2">
          {source && <Citation source={source} />}
          {confidence !== undefined && confidence >= 0 && confidence <= 1 && (
            <span className="text-2xs text-ink-soft">
              <SwapLabel first={words.confidence + ' · ' + new Intl.NumberFormat(locale, { style: 'percent' }).format(confidence)}
                second={words.corrected} showSecond={value.value !== field.value} align="start" />
            </span>
          )}
        </div>
        <Checkbox checked={value.verified} disabled={!value.value.trim()}
          label={<>{words.verify} <span className="sr-only">{field.label}</span></>}
          onCheckedChange={checked => onValueChange({ ...value, verified: checked === true })} />
      </div>
    </div>
  )
}
