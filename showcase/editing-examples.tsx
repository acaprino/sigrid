// Interactive examples for saving a local document and choosing a generated portrait.
import { useEffect, useRef, useState } from 'react'
import { AvatarPicker, GeneratedAvatar } from '../src/avatar-picker'
import { FormField, SaveStatus, type SaveStatusProps } from '../src/components'
import { Button, Cluster, Column, Input, Text } from '../src/primitives'
import { Section } from './parts'

const key = 'sigrid.showcase.save-example'
export function SaveExample() {
  const [draft, setDraft] = useState(() => {
    try { return localStorage.getItem(key) ?? 'Workshop agenda' } catch { return 'Workshop agenda' }
  })
  const [state, setState] = useState<SaveStatusProps['state']>('saved')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current !== null) clearTimeout(timer.current) }, [])
  function save(fail = false) {
    if (timer.current !== null) clearTimeout(timer.current)
    setState('saving')
    timer.current = setTimeout(() => {
      timer.current = null
      if (fail) { setState('failed'); return }
      try { localStorage.setItem(key, draft); setState('saved') } catch { setState('failed') }
    }, 350)
  }
  return <Section id="save-status" title="Save status" note="Save a title on this device or simulate a failed write and retry it.">
    <Column gap="sm">
      <FormField label="Document title"><Input value={draft} onChange={(event) => {
        if (timer.current !== null) clearTimeout(timer.current)
        setDraft(event.target.value)
        setState('unsaved')
      }} /></FormField>
      <SaveStatus state={state} onRetry={() => save()} />
      <Cluster><Button variant="outline" disabled={state === 'saving'} onClick={() => save()}>Save</Button>
        <Button variant="ghost" disabled={state === 'saving'} onClick={() => save(true)}>Simulate save error</Button></Cluster>
    </Column>
  </Section>
}
export function AvatarExample() {
  const [chosen, setChosen] = useState<{ displayName: string; seed: string } | null>(null)
  return <Section id="avatar-picker" title="Avatar picker" unframed note="Type a name to generate faces. Flick the coin, choose a thumbnail or shuffle, then confirm your choice.">
    <Column gap="md">
      <AvatarPicker defaultValue={{ displayName: 'Robin Vale' }} onComplete={setChosen} />
      {chosen && <Cluster><span className="block size-10"><GeneratedAvatar seed={chosen.seed} label={chosen.displayName} /></span>
        <Text as="p" role="status">{chosen.displayName}</Text></Cluster>}
    </Column>
  </Section>
}
