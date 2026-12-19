// One WebGPU renderer per visible study, using the peer's own frame scheduler, resizing and device recovery.
import { createGpuUniformsMap, rootPassthrough, shaderRendererGPU, withGpuRecovery, type GpuShaderDefinition } from 'shaders/core'
import imageTexture from 'shaders/core/ImageTexture'
import type { ShaderFrame, ShaderPreset } from './artwork'
import { definitionFor } from './definition'

function uniforms({ tuning, speed, settings, spot }: ShaderFrame) {
  const low = parseInt(tuning?.shadows?.slice(1) ?? '000000', 16)
  const high = parseInt(tuning?.highlights?.slice(1) ?? 'ffffff', 16)
  const path = tuning?.path
  const travel = tuning?.travel ?? 1
  return {
    ...tuning?.values, ...settings,
    speed: tuning?.playback === 'Reverse' ? -speed : speed,
    fxBounce: tuning?.playback === 'Bounce' ? 1 : 0,
    fxSlide: path === 'Slide' ? travel : 0, fxRise: path === 'Rise' ? travel : 0,
    fxOrbit: path === 'Orbit' ? travel : 0, fxSwing: path === 'Swing' ? travel : 0,
    fxPulse: path === 'Pulse' ? travel : 0, fxSpin: path === 'Spin' ? travel : 0,
    spotX: spot?.x ?? -1, spotY: spot?.y ?? -1,
    lowR: (low >> 16) / 255, lowG: ((low >> 8) & 255) / 255, lowB: (low & 255) / 255,
    highR: (high >> 16) / 255, highG: ((high >> 8) & 255) / 255, highB: (high & 255) / 255,
  }
}

export function mountShader(canvas: HTMLCanvasElement, preset: ShaderPreset, photo: string | undefined,
  frame: ShaderFrame, ready: () => void, unavailable: () => void) {
  const definition = definitionFor(preset, Boolean(photo))
  const renderer = withGpuRecovery(shaderRendererGPU(), { rebuild: initialize, onGiveUp: unavailable })
  let disposed = false
  let visible = true
  let loaded = false
  let previous: Record<string, number> = {}
  const keys = Object.keys(definition.props)

  function playback() {
    if (!renderer.isInitialized()) return
    // Keep painting until the first composition (including any image) has actually reached the canvas.
    const moving = visible && (!loaded || frame.speed !== 0)
    const cap = frame.maxFps
    renderer.setFrameRateCap(moving && cap && Number.isFinite(cap) ? Math.min(60, Math.max(10, cap)) : null)
    if (moving) renderer.startAnimation()
    else renderer.stopAnimation()
  }
  async function initialize() {
    if (disposed) return
    loaded = false
    renderer.setOnUnavailable(unavailable)
    renderer.setOnReady(() => {
      if (disposed) return
      loaded = true
      playback()
      ready()
    })
    await renderer.initialize({ canvas, colorSpace: 'srgb', resizeTarget: canvas })
    if (disposed || !renderer.isInitialized()) return
    previous = uniforms(frame)
    renderer.registerNode('root', rootPassthrough.fragment, null, null, {}, rootPassthrough)
    renderer.registerNode('study', definition.fragment, 'root', null, createGpuUniformsMap(definition, previous, 'study'), definition)
    if (photo) {
      const image = { url: photo, objectFit: preset.contain ? 'contain' : 'cover' }
      // The bridge accepts the generic definition after the URL and fit have been checked.
      const texture = createGpuUniformsMap(imageTexture as GpuShaderDefinition, image, 'photo')
      renderer.registerNode('photo', imageTexture.fragment, 'study', null, texture, imageTexture)
    }
    playback()
  }

  void initialize().catch(unavailable)
  return {
    update(next: ShaderFrame) {
      const changed = frame.speed !== next.speed || frame.maxFps !== next.maxFps
      const pointerOnly = !changed && frame.settings === next.settings && frame.tuning === next.tuning
      frame = next
      if (!renderer.isInitialized()) return
      // Stopping first lets the peer schedule one redraw for all changed uniforms, even on pause.
      if (changed) playback()
      if (pointerOnly) {
        const x = frame.spot?.x ?? -1
        const y = frame.spot?.y ?? -1
        if (previous.spotX !== x) renderer.updateUniformValue('study', 'spotX', x)
        if (previous.spotY !== y) renderer.updateUniformValue('study', 'spotY', y)
        previous.spotX = x
        previous.spotY = y
        return
      }
      const values: Record<string, number> = uniforms(frame)
      for (const key of keys) {
        if (previous[key] !== values[key]) renderer.updateUniformValue('study', key, values[key] ?? definition.props[key]!.default)
      }
      previous = values
    },
    show(next: boolean) {
      visible = next
      playback()
    },
    dispose() {
      disposed = true
      renderer.disposeRecovery()
      renderer.cleanup()
    },
  }
}
