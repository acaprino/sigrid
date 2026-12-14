// Fill each named prompt variable once. Values remain literal, including dollar signs and further placeholders.
import { useState } from 'react'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { Input } from '../primitives/input'
import { CopyButton } from '../components/copy-button'
import { FormField } from '../components/form-field'

export type PromptTemplateProps = {
  /** A variable between double braces, e.g. {{Language}}, becomes a required field. */
  template: string
  defaults?: Readonly<Record<string, string>>
  onUse?: (prompt: string) => void
}

const variable = /\{\{\s*([\p{L}_][\p{L}\p{M}\p{N}_ -]*)\}\}/gu

export function PromptTemplate(props: PromptTemplateProps) {
  return <TemplateFields key={props.template} {...props} />
}

function TemplateFields({ template, defaults, onUse }: PromptTemplateProps) {
  const words = useWords().aiDocuments
  const [values, setValues] = useState(() => new Map(Object.entries(defaults ?? {})))
  const names = new Set(Array.from(template.matchAll(variable), match => match[1]!.trim()))
  const ready = !!template.trim() && Array.from(names).every(name => values.get(name)?.trim())
  const prompt = template.replace(variable, (match, name: string) => values.get(name.trim())?.trim() || match)
  return (
    <div data-slot="prompt-template" className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        {Array.from(names, name => (
          <FormField key={name} label={name} className="min-w-0 flex-1 basis-40 wrap-anywhere" required>
            <Input value={values.get(name) ?? ''} onChange={event => setValues(new Map(values).set(name, event.target.value))} />
          </FormField>
        ))}
      </div>
      <p dir="auto" className="select-text text-sm whitespace-pre-wrap wrap-anywhere">{prompt}</p>
      <div className="flex flex-wrap items-center gap-2">
        {onUse && <Button variant="outline" size="sm" disabled={!ready} onClick={() => onUse(prompt)}>{words.use}</Button>}
        <CopyButton value={prompt} disabled={!ready} showLabel size="sm" />
      </div>
    </div>
  )
}
