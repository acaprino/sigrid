// The app owns the thread. A return summary points back to requests and an earlier report in it.
import * as React from 'react'
import { Chat, DecisionInbox, defineChatCard, type ChatHandle, type ChatMessage, type ChatPart, type DecisionItem } from '../../src/assemblies'
import { ChangeSummary, type AnswerResult, type RequestValues } from '../../src/components'
import { Column, Text } from '../../src/primitives'

const review = { id: 'guest', title: 'Update the guest list?' }
const notes = { id: 'notes', title: 'Include a welcome note?', primary: 'Include', secondary: 'Leave out' }
const choices = [{ value: 'yes', label: 'Include' }, { value: 'no', label: 'Leave out' }]

function initialParts(): ChatPart[] {
  return [
    { type: 'card', id: 'report', card: 'report', data: 'Two more rooms opened in the annex. Five rooms are now available.' },
    { type: 'permission', id: review.id, title: review.title, allowLabel: 'Update list', fields: [
      { type: 'text', id: 'name', label: 'Guest name', value: 'J. Rossi' },
      { type: 'number', id: 'guests', label: 'Guests', value: 2, min: 1 },
    ] },
    { type: 'inquiry', id: notes.id, question: notes.title, options: choices },
  ]
}

export function ReturnSummary({ animated }: { animated?: boolean }) {
  const thread = React.useRef<ChatHandle>(null)
  const [parts, setParts] = React.useState(initialParts)
  const [sent, setSent] = React.useState<ChatMessage[]>([])
  const answerNote = React.useCallback((text: string) => {
    setParts(current => current.map(part => part.type === 'inquiry' ? { ...part, decision: { answered: true, text } } : part))
  }, [])
  const cards = React.useMemo(() => {
    const open = (id: string) => thread.current?.reveal(id, { focus: true })
    return {
      report: defineChatCard<string>({ label: 'Room report', component: ({ data }) => <Text>{data}</Text> }),
      summary: defineChatCard<DecisionItem[]>({
        label: 'While you were away',
        component: ({ data, animated }) => (
          <Column gap="md">
            <DecisionInbox label="Guest decisions" decisions={data} animated={animated} onOpen={item => open(item.id)}
              onDecide={(_item, choice) => answerNote(choice === 'primary' ? notes.primary : notes.secondary)} />
            <ChangeSummary title="Since yesterday" animated={animated} changes={[
              { label: 'Available rooms', change: 'Up by 2 to 5', tone: 'good', onOpen: () => open('report') },
            ]} />
          </Column>
        ),
      }),
    }
  }, [answerNote])
  const decisions = [review, notes].filter(item => parts.some(part =>
    (part.type === 'inquiry' || part.type === 'permission') && part.id === item.id && !part.decision))
  const messages: ChatMessage[] = [
    { from: 'assistant', id: 'requests', text: '', parts },
    { from: 'assistant', id: 'return', text: '', parts: [{ type: 'card', id: 'summary', card: 'summary', data: decisions }] },
    ...sent,
  ]

  // Stand-in for a server that checks the whole request and returns the facts it actually saved.
  const save = async (values?: RequestValues): Promise<AnswerResult> => {
    const name = typeof values?.name === 'string' ? values.name.trim() : ''
    const count = values?.guests
    if (!name) return { problem: 'Check the guest list.', fields: { name: 'Enter the guest name.' } }
    if (typeof count !== 'number' || !Number.isInteger(count) || count < 1 || count > 4) {
      return { problem: 'Check the guest list.', fields: { guests: 'Choose one to four guests.' } }
    }
    setParts(current => current.map(part => part.type === 'permission' ? {
      ...part, fields: undefined, decision: { allowed: true, status: 'done', text: name },
      items: [{ id: 'booking', label: name, facts: [{ name: 'Guests', value: String(count) }] }],
    } : part))
  }
  return (
    <div className="flex h-[36rem] w-full min-w-0 flex-col">
      <Chat ref={thread} cards={cards} messages={messages} animated={animated}
        onSend={text => setSent(lines => [...lines, { from: 'user', text, id: 'line-' + lines.length }])}
        onAllowPermission={(_message, _part, _scope, values) => save(values)}
        onDenyPermission={() => setParts(current => current.map(part => part.type === 'permission'
          ? { ...part, decision: { allowed: false, text: 'Guest list unchanged' } } : part))}
        onAnswerInquiry={(_message, _part, answer) => {
          if (answer.kind === 'choice') answerNote(answer.labels.join(', '))
        }} />
    </div>
  )
}
