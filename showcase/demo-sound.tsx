// Each catalog demo has its own sound preferences and live interaction bridge.
import { useState, type ReactNode } from 'react'
import { createInteractionBridge, eventToSoundCue, InteractionProvider, InteractionSound, useInteraction, useInteractionEvents, useWords, type InteractionSoundCue } from '../src'
import { CommandsProvider, SoundSettings, useKeptSound } from '../src/assemblies'
import { DemoSettingsSection } from './parts'
import { Column, Text } from '../src/primitives'
import { useLocalSoundSamples } from './local-sound-samples'

function LastDemoEvent() {
  const { trace } = useInteraction()
  const events = useWords().soundSettings.events
  const [last, setLast] = useState<InteractionSoundCue | null>(() => [...trace()].reverse().map(eventToSoundCue).find(Boolean) ?? null)
  useInteractionEvents((event) => {
    const cue = eventToSoundCue(event)
    if (cue) setLast(cue)
  })
  return (
    <Text as="p" variant="caption">
      {last
        ? `Last demo event: ${events[last]}`
        : 'No sound event received from this demo yet.'}
    </Text>
  )
}

export function DemoSound({ id, children }: { id: string; children: ReactNode | ((settings: ReactNode) => ReactNode) }) {
  const [bridge] = useState(createInteractionBridge)
  const [sound, setSound] = useKeptSound(`sigrid.showcase.sound.${id}`)
  const samples = useLocalSoundSamples()
  const settings = (
    <DemoSettingsSection title="Sound" icon="notifications" summary={sound.enabled ? 'On' : 'Off'}>
      <Column width="prose" gap="sm">
        <Text as="p">Enable interaction sounds to hear this demo. You can also listen to any assigned sound on demand.</Text>
        <LastDemoEvent />
        <SoundSettings value={sound} onChange={setSound} samples={samples} />
      </Column>
    </DemoSettingsSection>
  )
  return (
    <InteractionProvider bridge={bridge}>
      <CommandsProvider palette={false} keysIn="[data-demo-sound]">
        <InteractionSound {...sound} samples={samples} />
        <Column data-demo-sound="">
          {typeof children === 'function' ? children(settings) : <>{children}{settings}</>}
        </Column>
      </CommandsProvider>
    </InteractionProvider>
  )
}
