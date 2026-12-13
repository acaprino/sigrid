// Prepare a plain-text copy locally. The editable original and the masked output stay separate.
import { useState } from 'react'
import { useWords } from '../words'
import { Checkbox } from '../primitives/checkbox'
import { Textarea } from '../primitives/textarea'
import { FormField } from '../components/form-field'
import { RedactionPreview } from '../components/redaction-preview'

export type RedactionDraft = { text: string; terms: readonly string[]; email: boolean; phone: boolean }

export type RedactionReviewProps = {
  value?: RedactionDraft
  onValueChange?: (draft: RedactionDraft) => void
  defaultText?: string
  defaultTerms?: readonly string[]
}

export function RedactionReview({ defaultText = '', defaultTerms = [], value, onValueChange }: RedactionReviewProps) {
  const words = useWords().aiDocuments
  const [own, setOwn] = useState<RedactionDraft>({ text: defaultText, terms: defaultTerms, email: true, phone: true })
  const draft = value ?? own
  const { text, terms, email, phone } = draft
  function update(patch: Partial<RedactionDraft>) {
    const next = { ...draft, ...patch }
    if (!value) setOwn(next)
    onValueChange?.(next)
  }
  return (
    <div data-slot="redaction-review" className="flex min-w-0 flex-col gap-4 text-sm">
      <FormField label={words.original}>
        <Textarea rows={4} value={text} spellCheck={false} onChange={event => update({ text: event.target.value })} />
      </FormField>
      <div role="group" aria-label={words.mask} className="flex flex-wrap gap-3">
        <Checkbox label={words.email} checked={email} onCheckedChange={next => update({ email: next === true })} />
        <Checkbox label={words.phone} checked={phone} onCheckedChange={next => update({ phone: next === true })} />
      </div>
      <FormField label={words.custom}>
        <Textarea rows={2} value={terms.join('\n')} spellCheck={false} onChange={event => update({ terms: event.target.value.split(/\r?\n/) })} />
      </FormField>
      <RedactionPreview text={text} email={email} phone={phone} terms={terms} />
    </div>
  )
}
