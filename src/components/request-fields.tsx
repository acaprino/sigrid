// A flat set of corrections for a single question. Values travel only with an affirmative answer.
import * as React from 'react'
import { Input } from '../primitives/input'
import { NumberField } from '../primitives/number-field'
import { Select, type SelectOption } from '../primitives/select'
import { Switch } from '../primitives/switch'
import { DateField, DateRangeField, type DateRange } from './DateField'
import { FormField } from './form-field'

/** One editable fact. Give each field a stable ID unique within this question. Dates are local YYYY-MM-DD. */
export type RequestField = {
  readonly id: string
  readonly label: string
  readonly help?: string | undefined
} & (
  | { type: 'text'; value: string }
  | { type: 'number'; value: number; min?: number; max?: number; step?: number }
  | { type: 'date'; value: string | null; min?: string; max?: string }
  | { type: 'range'; value: DateRange | null; min?: string; max?: string }
  | { type: 'choice'; value: string; options: readonly SelectOption[] }
  | { type: 'switch'; value: boolean }
)

/** All fields, including unchanged values. A choice carries the option value. Validate the entire set on the server. */
export type RequestValues = Readonly<Record<string, RequestField['value']>>

type Draft = Pick<RequestField, 'type' | 'value'>

function control(field: RequestField, value: RequestField['value'], change: (value: RequestField['value']) => void, disabled: boolean) {
  switch (field.type) {
    case 'text':
      return <Input disabled={disabled} value={String(value)} onChange={event => change(event.target.value)} />
    case 'number':
      return <NumberField className="max-w-full" disabled={disabled} value={Number(value)} onValueChange={change}
        min={field.min} max={field.max ?? Number.MAX_SAFE_INTEGER} step={field.step} />
    case 'switch':
      return <Switch disabled={disabled} checked={Boolean(value)} onCheckedChange={change} />
    case 'choice':
      return <Select disabled={disabled} options={field.options} value={String(value)} onValueChange={change} />
    case 'date':
      return <DateField disabled={disabled} value={typeof value === 'string' ? value : null} onChange={change}
        min={field.min} max={field.max} />
    case 'range':
      return <DateRangeField disabled={disabled} value={typeof value === 'object' ? value : null} onChange={change}
        min={field.min} max={field.max} />
  }
}

export function useRequestFields(fields: readonly RequestField[] | undefined, decided: boolean, disabled: boolean,
  errors?: Readonly<Record<string, string>>, animated?: boolean) {
  const [drafts, setDrafts] = React.useState<Map<string, Draft> | null>(null)
  React.useEffect(() => {
    if (decided) setDrafts(null)
  }, [decided])
  if (!fields?.length || decided) return {}
  const values: RequestValues = Object.fromEntries(fields.map(field => {
    const draft = drafts?.get(field.id)
    return [field.id, draft?.type === field.type ? draft.value : field.value]
  }))
  const editor = <div data-slot="request-fields" className="flex min-w-0 flex-col gap-3">
    {fields.map(field => {
      const error = errors?.[field.id]
      const change = (value: RequestField['value']) => {
        if (!disabled) setDrafts(previous => new Map(previous).set(field.id, { type: field.type, value }))
      }
      return <FormField key={field.id} label={field.label} help={field.help} animated={animated}
        error={typeof error === 'string' ? error : undefined}>
        {control(field, values[field.id]!, change, disabled)}
      </FormField>
    })}
  </div>
  return { editor, values }
}
