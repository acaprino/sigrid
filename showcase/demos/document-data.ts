// Fictional publishing documents shared by the catalogue previews and live examples.
import type { AnswerPart, DocumentSource, ExtractedField, ModelOption, ResponseBranch, TokenPiece } from '../../src/components'
import type { DocumentEdit } from '../../src/assemblies'

export const passages: DocumentSource[] = [
  { id: 'proof', title: 'Print estimate', location: 'p. 2', text: 'The first edition of Night Atlas contains 800 copies. The print budget is €4,800 including proofs.' },
  { id: 'delivery', title: 'Delivery note', location: 'p. 1', text: 'Deliver the 800 copies to the Harbour bookshop by 14 May. The shipping budget is €320.' },
  { id: 'launch', title: 'Event brief', location: 'Opening night', text: 'The Night Atlas launch starts at 18:30 on 16 May. The venue seats 70 people.' },
]
export const answer: AnswerPart[] = [
  { text: 'Printing and delivery together are budgeted at €5,120.', cite: ['proof', 'delivery'] },
  { text: 'The books arrive two days before the launch on 16 May.', cite: ['delivery', 'launch'] },
]
export const models: ModelOption[] = [
  { value: 'reader', label: 'Reader', description: 'Short passages · 8,192 tokens',
    efforts: [{ value: 'low', label: 'Fast' }, { value: 'high', label: 'Thorough' }] },
  { value: 'editor', label: 'Editor', description: 'Long documents · 32,768 tokens',
    efforts: [{ value: 'quick', label: 'Quick' }, { value: 'balanced', label: 'Balanced' }, { value: 'deep', label: 'Deep' }] },
  { value: 'local', label: 'Local', description: 'Fixed effort · 4,096 tokens' },
]
export const segments = [{ label: 'Instructions', tokens: 512 }, { label: 'Conversation', tokens: 3200 }, { label: 'Documents', tokens: 1920 }]
export const template = 'Summarize {{Document}} for {{Audience}}. Quote {{Document}} when giving figures.'
export const drafts: ResponseBranch[] = [
  { id: 'first', label: 'Brief', text: 'Night Atlas launches on 16 May at 18:30. Seats are limited to 70.' },
  { id: 'second', label: 'Invitation', text: 'Join us on 16 May at 18:30 for the first reading of Night Atlas. Reserve one of 70 seats.' },
  { id: 'third', label: 'Reminder', text: 'See you at 18:30 on 16 May for Night Atlas. Please bring your booking confirmation.' },
]
export const wording: TokenPiece[] = [
  'Our ', { id: 'tone', label: 'Tone', options: [{ text: 'first', probability: 0.62 }, { text: 'inaugural', probability: 0.31 }] },
  ' edition ', { id: 'verb', label: 'Verb', options: [{ text: 'includes', probability: 0.54 }, { text: 'contains', probability: 0.38 }] },
  ' 800 copies of Night Atlas.',
]
export const original = 'Our first edition includes 800 copies. The launch is on 14 May. Come early.'
export const edits: DocumentEdit[] = [
  { id: 'date', start: original.indexOf('14 May'), before: '14 May', after: '16 May', reason: 'Use the launch date from the event brief.' },
  { id: 'time', start: original.indexOf('Come early.'), before: 'Come early.', after: 'Doors open at 18:30.', reason: 'Give readers the exact time.' },
]
export const fields: ExtractedField[] = [
  { id: 'edition', label: 'Print run', value: '800', confidence: 0.98, source: passages[0] },
  { id: 'shipping', label: 'Shipping budget', value: '€370', confidence: 0.62, source: passages[1] },
  { id: 'venue', label: 'Venue capacity', value: '70', confidence: 0.95, source: passages[2] },
]
export const personal = 'Confirm proof AT-042 with Dana at dana@example.org or +1 202 555 0142. Quote AT-042 on the invoice.'
