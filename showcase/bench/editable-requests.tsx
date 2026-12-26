// The same controls in a stand-alone question and a real thread with a return summary.
import * as React from 'react'
import { Inquiry, PermissionRequest, type AnswerResult, type RequestField } from '../../src/components'
import { DecisionInbox } from '../../src/assemblies'
import { Button, Column, Text } from '../../src/primitives'
import { ReturnSummary } from '../demos/return-summary'

const fields: RequestField[] = [
  { type: 'text', id: 'guest', label: 'Guest', value: 'Rossi' },
  { type: 'number', id: 'children', label: 'Children', value: 0 },
  { type: 'date', id: 'pay', label: 'Pay by', value: '2026-11-02' },
  { type: 'range', id: 'stay', label: 'Stay', value: { start: '2026-11-04', end: '2026-11-07' } },
  { type: 'choice', id: 'room', label: 'Room', value: 'a', options: [{ value: 'a', label: 'Arno' }, { value: 'b', label: 'Boboli' }] },
  { type: 'switch', id: 'taxi', label: 'Taxi', value: false },
]

export default function EditableRequests() {
  const [history, log] = React.useState<string[]>([])
  const finish = React.useRef<(result: AnswerResult) => void>(() => {})
  const say = (text: string) => log(lines => [...lines, text])
  return <Column gap="lg" data-primary-region="">
    <PermissionRequest title="Book a room" fields={fields} allowLabel="Book room" holdToAllow
      caution={{ title: 'The card will be charged.' }}
      onAllow={(_scope, values) => new Promise<AnswerResult>(resolve => {
        say('book ' + JSON.stringify(values))
        finish.current = resolve
      })} onDeny={() => say('denied')} />
    <Button variant="outline" onClick={() => finish.current({ problem: 'Check the room.', fields: { guest: 'Give a full name.', room: 'Already taken.' } })}>Reject fields</Button>
    <Inquiry question="Arrange a pickup?" fields={fields.slice(-1)} onSubmit={(_answer, values) => say('pickup ' + JSON.stringify(values))} />
    <DecisionInbox decisions={[{ id: 'only', title: 'Check contract', secondary: 'Postpone' }, { id: 'one', title: 'Release notes', primary: 'Read' }]}
      onOpen={item => say('open ' + item.id)} onDecide={(item, answer) => say(item.id + ' ' + answer)} />
    <Text data-testid="history">{history.join(' | ')}</Text>
    <ReturnSummary />
  </Column>
}
