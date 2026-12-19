// @vitest-environment node
// Protect the optional entry's public studies and the loading cost of one background.
import { build } from 'esbuild'
import { expect, test } from 'vitest'
import * as shaders from '../src/shaders'
import { byEntry } from '../showcase/editor/entries'
import { root } from './helpers'

test('each Sigrid study is available by name with valid dial defaults', () => {
  const { ShaderArtwork, ...presets } = shaders
  expect(typeof ShaderArtwork).toBe('function')
  expect(new Set(Object.values(presets).map(preset => preset.name)).size).toBe(43)
  expect(Object.values(presets).filter(preset => preset.name === 'Blue plasma')).toHaveLength(3)
  expect(byEntry(Object.keys(shaders))).toEqual([['@acaprino/sigrid/shaders', Object.keys(shaders)]])
  for (const preset of Object.values(presets)) {
    expect(preset.paint || preset.filter, preset.name).toBeTruthy()
    for (const control of Object.values(preset.controls)) {
      if (typeof control === 'string') continue
      const [, initial, min, max] = control
      expect(initial).toBeGreaterThanOrEqual(min)
      expect(initial).toBeLessThanOrEqual(max)
    }
  }
})

test('importing one study leaves other presets out and keeps the GPU peer in a lazy chunk', async () => {
  const app = await build({
    stdin: { contents: "export { ShaderArtwork, flutedGlass } from './src/shaders'", resolveDir: root },
    bundle: true, write: false, format: 'esm', splitting: true, outdir: 'out', packages: 'external', jsx: 'automatic',
  })
  const entry = app.outputFiles.find(file => file.path.endsWith('/stdin.js') || file.path.endsWith('\\stdin.js'))!
  expect(entry.text).toContain('Fluted glass')
  expect(entry.text).not.toContain('shaders/core')
  const bundle = app.outputFiles.map(file => file.text).join('\n')
  expect(bundle).toContain('shaders/core')
  expect(bundle).not.toMatch(/Tidal type|Iris fold|Node pulse|Amber halo|Blue plasma|\.webp|\.mp4/)
})
