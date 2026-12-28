// Generate model instructions from the active library without importing a renderer.
import type { AnyGenerativePart, GenFieldSchema, GenerativeLibrary, GenerativePartRole, GenerativePromptOptions } from './generative-schema'

// ---------------------------------------------------------------------------
// System Prompt Generator (`library.prompt()`)
// ---------------------------------------------------------------------------

function formatFieldType(schema: GenFieldSchema): string {
  let base: string
  switch (schema.type) {
    case 'string':
      base = 'string'
      break
    case 'number':
      base = 'number'
      break
    case 'boolean':
      base = 'boolean'
      break
    case 'value':
      base = 'string | number'
      break
    case 'enum':
      base = (schema.values ?? []).map((v) => `"${v}"`).join(' | ')
      break
    case 'node':
      base = 'Node'
      break
    case 'nodes':
      base = 'Node[]'
      break
    case 'array': {
      const item = schema.item ?? { type: 'value' }
      const itemType = formatFieldType(item)
      const needsParens =
        item.nullable === true ||
        item.type === 'value' ||
        (item.type === 'enum' && (item.values?.length ?? 0) > 1)
      base = needsParens ? `(${itemType})[]` : `${itemType}[]`
      break
    }
    case 'object': {
      const shape = schema.shape ?? {}
      const entries = Object.entries(shape).map(([k, s]) => `${k}${s.optional ? '?' : ''}: ${formatFieldType(s)}`)
      base = `{ ${entries.join(', ')} }`
      break
    }
    case 'record':
      base = `Record<string, ${formatFieldType(schema.value ?? { type: 'value' })}>`
      break
  }
  return schema.nullable ? `${base} | null` : base
}

function formatPartSignature<Out>(part: AnyGenerativePart<Out>): string {
  const pos = new Set(part.positional ?? [])
  const posArgs = (part.positional ?? []).map((key) => {
    const field = part.props[key]
    return field ? `${key}${field.optional ? '?' : ''}: ${formatFieldType(field)}` : key
  })
  const namedArgs = Object.entries(part.props)
    .filter(([key]) => !pos.has(key))
    .map(([key, field]) => `${key}${field.optional ? '?' : ''}=${formatFieldType(field)}`)
  const all = [...posArgs, ...namedArgs].join(', ')
  return `- ${part.name}(${all}) — ${part.description}`
}

/** Generates the system prompt instructions teaching an LLM how to stream valid Sigrid UI trees. */
export function generativePrompt<Out>(
  library: GenerativeLibrary<Out>,
  options?: GenerativePromptOptions,
): string {
  const mode = options?.mode ?? 'standalone'
  const fence = options?.fenceLanguage ?? 'sigrid-ui'
  const roles: readonly GenerativePartRole[] = ['layout', 'surface', 'content', 'form', 'action']
  const sections: string[] = []

  sections.push(
    mode === 'fenced'
      ? `When an interactive UI helps the user read metrics, inspect items, or take an action, embed a \`\`\`${fence} fenced block using Sigrid's streaming UI language.`
      : `Respond with Sigrid's streaming UI language (${fence}) only. Do not wrap the output in prose or HTML.`,
  )

  sections.push(
    [
      '## Syntax rules',
      '1. Declare `root = ...` first using forward references so the UI streams progressively top-to-bottom.',
      ...(library.parts.has('Column') && library.parts.has('Metric')
        ? ['   root = Column([summary])', '   summary = Metric("Revenue", "€4,800", delta="+12%", direction="up")']
        : []),
      '2. Every binding is `name = Component(positional..., key=value)`. Strings use double quotes `"..."`; arrays use `[...]`; objects use `{ key: value }`.',
      '3. Define each referenced binding exactly once. Never emit HTML, CSS classes, or executable code.',
      '4. Never nest forms. Use only intents the application provides.',
    ].join('\n'),
  )

  sections.push(
    [
      '## Sigrid design & ADHD rules',
      mode === 'fenced'
        ? '- In Chat, leave the primary action to the composer. Keep generated actions secondary.'
        : '- Use at most one primary action in this region, including form submission. Read-only content needs none.',
      '- Use the listed text roles and spacing steps. The host controls typography, icons, colours and motion.',
      '- Keep labels and units visible. Explain status in words so it stays clear without colour or motion.',
      '- Never nest a `Card` inside another `Card`: group inside cards with `Column`, `Section`, or `Separator`.',
      '- Show at most five primary choices per group.',
      '- Write concise, concrete labels and verb-first action buttons (never "OK" or "Yes").',
      '- Keep the task in place. Show essential information inline. Let the reader open optional details.',
      '- Use only the listed components. The app chooses navigation, sheets and modal dialogs from allowed intents.',
      '- Leave completion messages, Undo and permission requests to the host. Never claim an action succeeded before the host reports it.',
      ...(library.parts.has('Button') || library.parts.has('Form')
        ? ['- Reserve confirmation for irreversible or sensitive actions. Mark destructive operations as destructive. Omit confirm and destructive for routine reversible changes.']
        : []),
    ].join('\n'),
  )

  const byRole: string[] = ['## Allowed components']
  for (const role of roles) {
    const group = library.partList.filter((part) => part.role === role)
    if (group.length === 0) continue
    byRole.push(`### ${role[0]!.toUpperCase()}${role.slice(1)}`)
    for (const part of group) byRole.push(formatPartSignature(part))
  }
  sections.push(byRole.join('\n'))

  if (options?.instructions?.trim()) {
    sections.push(`## Application instructions\n${options.instructions.trim()}`)
  }

  return sections.join('\n\n')
}
