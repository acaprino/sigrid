// OpenCode v2 server plugin for @acaprino/sigrid.
// Reads the bundled skills/*/SKILL.md files beside this module and registers them via ctx.skill.transform,
// yielding to any project or user skill that already defines the same id.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = dirname(fileURLToPath(import.meta.url))
const skillsDir = join(root, 'skills')

// shortcut: single-line unquoted frontmatter keys only, expand if a bundled skill adopts multiline YAML
/** Parse frontmatter (name, description) and Markdown body from a SKILL.md file. */
export function parseSkillFile(file, fallbackId) {
  const raw = readFileSync(file, 'utf8').replace(/\r\n/g, '\n')
  let name = fallbackId
  let description
  let content = raw

  if (raw.startsWith('---\n')) {
    const end = raw.indexOf('\n---\n', 4)
    if (end !== -1) {
      content = raw.slice(end + 5).replace(/^\n+/, '')
      for (const line of raw.slice(4, end).split('\n')) {
        const match = /^([a-zA-Z0-9_-]+):\s*(.*)$/.exec(line)
        if (!match) continue
        const value = match[2].trim()
        if (match[1] === 'name' && value) name = value
        if (match[1] === 'description' && value) description = value
      }
    }
  }

  return { id: fallbackId, name, description, autoinvoke: true, path: file, content }
}

/** Load every skill folder under skills/<id>/SKILL.md in deterministic order. */
export function loadBundledSkills(dir = skillsDir) {
  const skills = []
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const file = join(dir, entry.name, 'SKILL.md')
    if (!existsSync(file)) continue
    skills.push(parseSkillFile(file, entry.name))
  }
  return skills
}

export default {
  id: 'sigrid',
  async setup(ctx) {
    const skills = loadBundledSkills()
    await ctx.skill.transform((editor) => {
      for (const skill of skills) {
        if (!editor.get(skill.id)) editor.add(skill)
      }
    })
  },
}
