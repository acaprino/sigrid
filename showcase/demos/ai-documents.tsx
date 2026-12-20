// Live AI and publishing workflows. No external requests or model credentials.
import { useState } from 'react'
import {
  CitedAnswer, ContextMeter, ContextPicker, DocumentSearch, ExtractionField, FormField, ModelSelector,
  RedactionPreview, ResponseBranches, SourceList, TextDiff, TokenAlternatives, type ExtractedValue,
  type ModelSelection, type ResponseBranch,
} from '../../src/components'
import { DocumentAssistant, ExtractionReview, RedactionReview, RevisionReview, PromptTemplate } from '../../src/assemblies'
import { Textarea } from '../../src/primitives'
import { Section, See } from '../parts'
import { answer, drafts, edits, fields, models, original, passages, personal, segments, template, wording } from './document-data'

export function ModelDemo() {
  const [model, setModel] = useState<ModelSelection>({ model: 'reader', effort: 'high' })
  const [compact, setCompact] = useState(false)
  const [selected, setSelected] = useState(passages.map(source => source.id))
  const limit = model.model === 'reader' ? 8192 : model.model === 'editor' ? 32768 : 4096
  return (
    <Section id="model-selector" title="Model and context" note="Switch between example models, then remove documents or compact the conversation. These token counts are sample measurements.">
      <div className="flex w-full max-w-xl flex-col gap-6">
        <ModelSelector models={models} value={model} onValueChange={setModel} />
        <ContextPicker sources={passages} value={selected} onValueChange={setSelected} />
        <ContextMeter limit={limit} defaultOpen segments={[
          segments[0]!, { label: 'Conversation', tokens: compact ? 460 : 3200 },
          { label: 'Documents', tokens: selected.length * 640 },
        ]} onCompact={compact ? undefined : () => setCompact(true)} />
      </div>
    </Section>
  )
}

export function TemplateDemo() {
  const [prompt, setPrompt] = useState('')
  return (
    <Section id="prompt-template" title="Prompt template" note="Fill a variable once and reuse it throughout the prompt. Insert the result into an editable draft.">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <PromptTemplate template={template} defaults={{ Document: 'Print estimate', Audience: 'the publisher' }} onUse={setPrompt} />
        <FormField label="Draft"><Textarea rows={3} value={prompt} onChange={event => setPrompt(event.target.value)} /></FormField>
      </div>
    </Section>
  )
}

export function BranchDemo() {
  const [branches, setBranches] = useState<ResponseBranch[]>(drafts)
  const [value, setValue] = useState('second')
  return (
    <Section id="response-branches" title="Response branches" note="Compare three drafts of an invitation. Each draft keeps its own rating. Press the same rating to withdraw it.">
      <div className="w-full max-w-xl">
        <ResponseBranches branches={branches} value={value} onValueChange={setValue}
          onFeedback={(id, vote) => setBranches(branches.map(branch => branch.id === id ? { ...branch, vote } : branch))} />
      </div>
    </Section>
  )
}

export function AlternativeDemo() {
  const [choices, setChoices] = useState<Record<string, number>>({})
  return (
    <Section id="token-alternatives" title="Token alternatives" note="Choose a different word in place, copy the sentence or restore the original. Probabilities come from the example data.">
      <TokenAlternatives pieces={wording} value={choices} onValueChange={setChoices} />
    </Section>
  )
}

export function CitedDemo() {
  return (
    <Section id="cited-answer" title="Cited answer" note="Inspect any numbered citation to check a claim. The source list preserves the same numbering.">
      <div className="flex w-full max-w-xl flex-col gap-3">
        <CitedAnswer parts={answer} sources={passages} />
        <SourceList sources={passages} defaultOpen />
        <See view="assemblies" id="document-assistant">Search these sources</See>
      </div>
    </Section>
  )
}

export function SearchDemo() {
  return (
    <Section id="document-search" title="Document search" note="Search a passage literally. Enter moves to the next match and Shift + Enter goes back.">
      <div className="w-full max-w-xl"><DocumentSearch text={passages.map(source => source.text).join('\n\n')} defaultQuery="budget" /></div>
    </Section>
  )
}

export function DiffDemo() {
  const [after, setAfter] = useState('Our first edition includes 800 copies. The launch is on 16 May. Doors open at 18:30.')
  return (
    <Section id="text-diff" title="Text differences" note="Edit the new draft to compare it with the original. Deletions are struck through and insertions are underlined.">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <FormField label="New draft"><Textarea value={after} rows={3} onChange={event => setAfter(event.target.value)} /></FormField>
        <TextDiff before={original} after={after} />
        <See view="assemblies" id="revision-review">Review individual changes</See>
      </div>
    </Section>
  )
}

export function FieldDemo() {
  const field = fields[1]!
  const [value, setValue] = useState<ExtractedValue>({ value: field.value, verified: false })
  return (
    <Section id="extraction-field" title="Extraction field" note="Check the shipping budget against the delivery note. Editing the amount clears the verification.">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <ExtractionField field={field} value={value} onValueChange={setValue} />
        <See view="assemblies" id="extraction-review">Verify the whole record</See>
      </div>
    </Section>
  )
}

export function MaskDemo() {
  return (
    <Section id="redaction-preview" title="Masked text" note="Repeated matches share a placeholder. This plain-text preview only receives the filtered output in its rendered content.">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <RedactionPreview text={personal} terms={['AT-042', 'Dana']} />
        <See view="assemblies" id="redaction-review">Choose what to mask</See>
      </div>
    </Section>
  )
}

export function AssistantDemo() {
  const [extra, setExtra] = useState('')
  const sources = extra.trim() ? [...passages, { id: 'mine', title: 'My notes', text: extra }] : passages
  return (
    <Section id="document-assistant" title="Document assistant" note="Search by keyword to retrieve exact passages locally. Try budget or launch, or add your own notes. Select My notes to include the new passage. Your draft and other choices stay in place.">
      <div className="flex w-full max-w-xl flex-col gap-4">
        <FormField label="Additional notes"><Textarea rows={2} placeholder="Paste an optional passage" value={extra} onChange={event => setExtra(event.target.value)} /></FormField>
        <DocumentAssistant sources={sources} defaultQuestion="budget" />
      </div>
    </Section>
  )
}

export function RevisionDemo() {
  return (
    <Section id="revision-review" title="Revision review" note="Accept or reject each suggestion. Only accepted edits appear in the copyable draft. Undo returns a change to review.">
      <div className="w-full max-w-xl"><RevisionReview original={original} edits={edits} /></div>
      <See view="assemblies" id="file-changes-review">Review code changes across files</See>
    </Section>
  )
}

export function ExtractionDemo() {
  return (
    <Section id="extraction-review" title="Extraction review" note="Verify these example fields against the sources. The shipping amount contains a transcription error. Correct it and verify all three fields to copy JSON.">
      <div className="w-full max-w-xl"><ExtractionReview fields={fields} /></div>
    </Section>
  )
}

export function RedactionDemo() {
  return (
    <Section id="redaction-review" title="Redaction review" note="Mask common email addresses, international phone numbers and exact terms in a plain-text copy. Review the result manually before sharing.">
      <div className="w-full max-w-xl"><RedactionReview defaultText={personal} defaultTerms={['AT-042', 'Dana']} /></div>
    </Section>
  )
}
