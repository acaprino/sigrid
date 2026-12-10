// Register the same packaged skills that the OpenCode adapter reads.
import { dirname } from 'node:path'
import { loadBundledSkills } from './opencode.mjs'

export const name = 'sigrid-skills'
export const inject = ['skills']
export function apply(ctx) {
  for (const { name, description, path, content } of loadBundledSkills()) {
    ctx.skills.register({ name, description, path, content, source: 'bundled',
      resourceBase: { kind: 'directory', path: dirname(path) } })
  }
}
