// The optional app entry with its default poster and an editable frame.
import { useState } from 'react'
import { Button, Cluster, Column, Text } from '../../src/primitives'
import { ShaderArtwork, flutedGlass } from '../../src/shaders'

const poster = new URL('../shaders/glass.webp', import.meta.url).href

export default function ShaderBench() {
  const [paused, setPaused] = useState(false)
  const [ready, setReady] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [edited, setEdited] = useState(false)
  return (
    <Column gap="md">
      <div className="aspect-video w-full">
        <ShaderArtwork aria-label="Fluted glass" preset={flutedGlass} poster={poster} maxFps={30}
          paused={paused} tuning={edited ? { values: { fxFlutes: 12 } } : undefined}
          onReady={() => setReady(true)} onUnavailable={() => setUnavailable(true)}>
          <div className="absolute start-3 bottom-3">
            <Button glass="dark" variant="outline" aria-pressed={edited} onAction={() => setEdited(!edited)}>Wider flutes</Button>
          </div>
        </ShaderArtwork>
      </div>
      <Cluster>
        <Button variant="outline" aria-pressed={paused} onAction={() => setPaused(!paused)}>Pause</Button>
        <Text role="status">{unavailable ? 'No WebGPU' : ready ? 'Rendered' : 'Poster'}</Text>
      </Cluster>
    </Column>
  )
}
