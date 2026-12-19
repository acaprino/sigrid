// Load only the stock renderer and the components used by the library recipes.
import { createElement, type ReactElement } from 'react'
import {
  Ascii, BrightnessContrast, Dither, FilmGrain, FlutedGlass, Halftone, ImageTexture, LightLeak, Nebula,
  Pixelate, Plasma, Posterize, RadialGradient, WaveDistortion, Shader, SolidColor,
} from 'shaders/react'
import type { Layer } from './recipes'

export const components = {
  Ascii, BrightnessContrast, Dither, FilmGrain, FlutedGlass, Halftone, ImageTexture, LightLeak, Nebula,
  Pixelate, Plasma, Posterize, RadialGradient, WaveDistortion, SolidColor,
}

function renderLayer({ type, props, children }: Layer): ReactElement {
  return createElement(components[type], { ...props, key: type }, children?.[0] && renderLayer(children[0]))
}

export default function LibraryArtwork({ layer, ready, unavailable }: { layer: Layer[]; ready: () => void; unavailable: () => void }) {
  return (
    <Shader disableTelemetry colorSpace="srgb" onReady={ready} onUnavailable={unavailable} style={{ width: '100%', height: '100%' }}>
      {layer.map(renderLayer)}
    </Shader>
  )
}
