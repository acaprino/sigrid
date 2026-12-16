// Isolated bench for notices over footers: an error notice (which stays until it is closed) shown over the always-visible
// foot of a `Panel` and the foot of a centred `Dialog`, in a whole-screen `AppShell` whose own footer sits under them
// (`--bottom-bar-room`), and of a side sheet (`Dialog drawer`). The buttons of every foot must stay clear of the stack (`--toasts-room`).
import * as React from 'react'
import { AppShell, Panel } from '../../src/layout'
import { Button, Column, Text } from '../../src/primitives'
import { Dialog, Toasts, type ToastItem } from '../../src/components'

const RECEIPT = Array.from({ length: 40 }, (_, i) => `Line ${i + 1}: breakfast, room service and city tax`)

export default function ToastsFootersBench() {
  const nextId = React.useRef(1)
  const [items, setItems] = React.useState<ToastItem[]>([])
  const [receipt, setReceipt] = React.useState(false)
  const [details, setDetails] = React.useState(false)
  const [left, setLeft] = React.useState(0)

  const addError = () => {
    const num = nextId.current++
    setItems((prev) => [...prev, { id: `error-${num}`, text: `The payment could not be saved ${num}`, kind: 'error' }])
  }

  return (
    <AppShell contentLabel="Room" footer={<Text variant="muted">Connected</Text>}>
      <Panel
        title="Room"
        footer={
          <>
            <Button variant="outline" onClick={() => setLeft((n) => n + 1)}>Leave the room</Button>
            <Button onClick={() => setReceipt(true)}>Open receipt</Button>
          </>
        }
      >
        <Column gap="sm" pad="md">
          <Text variant="muted" data-testid="toasts-footers-telemetry">
            notices:{items.length} left:{left} receipt:{receipt ? 'open' : 'closed'}
          </Text>
          <Button variant="outline" size="sm" onClick={addError}>Show error</Button>
          <Button variant="outline" size="sm" onClick={() => setDetails(true)}>Open details</Button>
          <Button variant="ghost" size="sm" onClick={() => setItems([])}>Clear notices</Button>
        </Column>
      </Panel>
      <Dialog
        open={receipt}
        onOpenChange={setReceipt}
        title="Receipt"
        description="Room 12, two nights."
        footer={
          <>
            <Button variant="outline" onClick={addError}>Show error</Button>
            <Button onClick={() => setReceipt(false)}>Close</Button>
          </>
        }
      >
        {/* As long as a receipt: the window reaches the foot of the screen, where the notices sit. */}
        <Column gap="sm">
          {RECEIPT.map((line) => <Text key={line}>{line}</Text>)}
        </Column>
      </Dialog>
      <Dialog
        drawer
        open={details}
        onOpenChange={setDetails}
        title="Details"
        footer={
          <>
            <Button variant="outline" onClick={addError}>Show error</Button>
            <Button onClick={() => setDetails(false)}>Done</Button>
          </>
        }
      >
        <Text>Two nights, breakfast included.</Text>
      </Dialog>
      <Toasts items={items} onDismiss={(id) => setItems((prev) => prev.filter((item) => item.id !== id))} />
    </AppShell>
  )
}
