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
  const currentDraft = useRef(draft)
  const cancel = useRef<(() => void) | null>(null)
  useEffect(() => () => cancel.current?.(), [])
  function save(fail = false) {
    if (cancel.current !== null) return Promise.reject(new Error('Save already in progress'))
    const submitted = currentDraft.current
    setState('saving')
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        cancel.current = null
        try {
          if (fail) throw new Error('Simulated save failure')
          localStorage.setItem(key, submitted)
          setState(currentDraft.current === submitted ? 'saved' : 'unsaved')
          resolve()
        } catch (error) {
          setState('failed')
          reject(error)
        }
      }, 350)
      cancel.current = () => {
        clearTimeout(timer)
        cancel.current = null
        reject(new Error('Save canceled'))
      }
    })
  }
  return <Section id="save-status" title="Save status" note="Save a title on this device or simulate a failed write and retry it.">
    <Column gap="sm">
      <FormField label="Document title"><Input value={draft} onChange={(event) => {
        currentDraft.current = event.currentTarget.value
        setDraft(currentDraft.current)
        if (cancel.current === null) setState('unsaved')
      }} /></FormField>
      <SaveStatus state={state} onRetry={() => save()}
        details={state === 'failed' ? { label: 'Save details', children: 'Your title is still in the field. Retry before leaving this page.' } : undefined} />
      <Cluster><Button variant="outline" loading={state === 'saving'} onAction={() => save()}>Save</Button>
        <Button variant="ghost" disabled={state === 'saving'} onAction={() => save(true)}>Simulate save error</Button></Cluster>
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
