import { useState } from 'react'
import { Chat, type ChatDocumentAgent, type ChatMessage } from '../../src/assemblies'
import { sampleBrief } from './artcraft-sample'

// A deterministic, offline adapter. In an app the next step comes from its authorised model.
const replace: ChatDocumentAgent = async ({ prompt, steps }) => {
  const match = /^replace (.+) with (.+)$/i.exec(prompt)
  if (!match) return { message: 'Try “Replace 15:00 with 16:00”.' }
  if (!steps.length) return { tool: 'read_document', args: {} }
  if (steps.length === 1) {
    const { text } = steps[0]!.result as { text: string }
    if (!text.includes(match[1]!)) return { message: 'Text not found.' }
    return { tool: 'replace_text', args: { find: match[1]!, replacement: match[2]! } }
  }
  return { message: 'Replacements made: ' + (steps[1]!.result as { replaced: number }).replaced }
}

export function ChatDocumentsDemo() {
  const [file] = useState(sampleBrief)
  const [messages, setMessages] = useState<ChatMessage[]>([{
    id: 'brief', from: 'assistant', attachments: [file],
    text: 'Open the brief, choose Live agent and type “Replace 15:00 with 16:00”. This offline example understands only “Replace … with …”.',
  }])
  return <div className="flex h-80 w-full min-w-0 flex-col">
    <Chat messages={messages} documents={{ agent: replace }} onSend={text => setMessages(items => [
      ...items, { id: String(items.length), from: 'user', text },
      { id: String(items.length + 1), from: 'assistant', text: 'Choose Live agent in the document to edit it.', attachments: [file] },
    ])} />
  </div>
}
