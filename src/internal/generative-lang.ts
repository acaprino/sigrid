// Resolve a program against its component library. No DOM, React or host calls.
import {
  isSafeIdentifier, MAX_GENERATIVE_DEPTH, MAX_GENERATIVE_NODES, MAX_PRIMARY_CHOICES, parseGenerativeProgram,
  type GenCallExpr, type GenDiagnostic, type GenExpr, type GenProgram,
} from './generative-parser'
import { g, type GenFieldSchema, type GenerativeLibrary, type GenResolvedNode, type GenResolvedTree } from './generative-schema'

export * from './generative-parser'
export * from './generative-schema'
export { generativePrompt } from './generative-prompt'

// ---------------------------------------------------------------------------
// Tree resolution, layout corrections and action validation
// ---------------------------------------------------------------------------

export type ResolveGenerativeOptions = {
  readonly streaming?: boolean | undefined
  /** Whether the root region may render one solid primary button. False when inline inside `Chat` (`PromptInput` owns primary). */
  readonly allowSolidPrimary?: boolean | undefined
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/

/** Validates a strict `YYYY-MM-DD` calendar date via UTC round-trip (rejects e.g. `"2026-02-30"`, `"2026-99-99"`). */
export function isValidIsoDate(s: string): boolean {
  const m = ISO_DATE_RE.exec(s)
  if (!m) return false
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const dt = new Date(Date.UTC(year, month - 1, day))
  if (year < 100) dt.setUTCFullYear(year, month - 1, day)
  return dt.getUTCFullYear() === year && dt.getUTCMonth() === month - 1 && dt.getUTCDate() === day
}

type EvalContext<Out> = {
  readonly program: GenProgram
  readonly library: GenerativeLibrary<Out>
  readonly streaming: boolean
  readonly diagnostics: GenDiagnostic[]
  readonly visiting: Set<string>
  readonly primaryBudget: { remaining: number }
  formFields: Set<string> | null
  nodeCount: number
  hasPending: boolean
}

function evalScalarOrData<Out>(
  expr: GenExpr | undefined,
  schema: GenFieldSchema,
  ctx: EvalContext<Out>,
  depth: number,
  pathId: string,
  insideSurface: boolean,
  propTarget: string,
): { readonly ok: boolean; readonly value: unknown; readonly pending?: boolean } {
  if (!expr) {
    if (schema.defaultValue !== undefined) return { ok: true, value: schema.defaultValue }
    if (schema.optional) return { ok: true, value: undefined }
    return { ok: false, value: undefined }
  }
  if (expr.kind === 'null' && schema.nullable === true) {
    return { ok: true, value: null }
  }

  switch (schema.type) {
    case 'string': {
      if (expr.kind === 'string') return { ok: true, value: expr.value }
      if (expr.kind === 'number' || expr.kind === 'boolean') return { ok: true, value: String(expr.value) }
      if (expr.kind === 'ref' && !ctx.program.bindings.has(expr.name) && !ctx.program.pendingBindings.has(expr.name)) {
        return { ok: true, value: expr.name }
      }
      ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected string for '${propTarget}'.`, target: propTarget })
      return schema.defaultValue !== undefined
        ? { ok: true, value: schema.defaultValue }
        : schema.optional
          ? { ok: true, value: undefined }
          : { ok: false, value: undefined }
    }
    case 'value': {
      if (expr.kind === 'string' || expr.kind === 'number') return { ok: true, value: expr.value }
      if (expr.kind === 'boolean') return { ok: true, value: String(expr.value) }
      if (expr.kind === 'ref' && !ctx.program.bindings.has(expr.name) && !ctx.program.pendingBindings.has(expr.name)) {
        return { ok: true, value: expr.name }
      }
      ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected string or number for '${propTarget}'.`, target: propTarget })
      return schema.defaultValue !== undefined
        ? { ok: true, value: schema.defaultValue }
        : schema.optional
          ? { ok: true, value: undefined }
          : { ok: false, value: undefined }
    }
    case 'number': {
      const raw =
        expr.kind === 'number'
          ? expr.value
          : expr.kind === 'string' && expr.value.trim() !== ''
            ? Number(expr.value)
            : NaN
      if (Number.isFinite(raw)) {
        let clamped = raw
        if (schema.min !== undefined && clamped < schema.min) clamped = schema.min
        if (schema.max !== undefined && clamped > schema.max) clamped = schema.max
        return { ok: true, value: clamped }
      }
      ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected number for '${propTarget}'.`, target: propTarget })
      return schema.defaultValue !== undefined
        ? { ok: true, value: schema.defaultValue }
        : schema.optional
          ? { ok: true, value: undefined }
          : { ok: false, value: undefined }
    }
    case 'boolean': {
      if (expr.kind === 'boolean') return { ok: true, value: expr.value }
      if (expr.kind === 'string' && (expr.value === 'true' || expr.value === 'false')) {
        return { ok: true, value: expr.value === 'true' }
      }
      ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected boolean for '${propTarget}'.`, target: propTarget })
      return schema.defaultValue !== undefined
        ? { ok: true, value: schema.defaultValue }
        : schema.optional
          ? { ok: true, value: undefined }
          : { ok: false, value: undefined }
    }
    case 'enum': {
      const allowedValues = schema.values ?? []
      const candidate =
        expr.kind === 'string'
          ? expr.value
          : expr.kind === 'ref' && !ctx.program.bindings.has(expr.name)
            ? expr.name
            : null
      if (candidate !== null && allowedValues.includes(candidate)) {
        return { ok: true, value: candidate }
      }
      // Mid-stream partial string prefix of a valid enum value: hold default or wait quietly without spurious error.
      if (
        ctx.streaming &&
        expr.kind === 'string' &&
        expr.partial &&
        allowedValues.some((allowed) => allowed.startsWith(expr.value))
      ) {
        if (schema.defaultValue !== undefined) return { ok: true, value: schema.defaultValue }
        if (schema.optional) return { ok: true, value: undefined }
        return { ok: false, value: undefined, pending: true }
      }
      ctx.diagnostics.push({
        code: 'invalid-prop',
        message: `Invalid option for '${propTarget}'; allowed: ${allowedValues.join(', ')}.`,
        target: propTarget,
      })
      return schema.defaultValue !== undefined
        ? { ok: true, value: schema.defaultValue }
        : schema.optional
          ? { ok: true, value: undefined }
          : { ok: false, value: undefined }
    }
    case 'node': {
      if (expr.kind === 'null') return { ok: true, value: null }
      const node = evalNodeExpr(expr, ctx, depth + 1, pathId, insideSurface)
      if (!node) {
        return schema.optional ? { ok: true, value: undefined } : { ok: false, value: null }
      }
      return { ok: true, value: node }
    }
    case 'nodes': {
      const items = expr.kind === 'array' ? expr.items : [expr]
      const cap = schema.max ?? MAX_GENERATIVE_NODES
      if (!ctx.streaming && items.length > cap) {
        ctx.diagnostics.push({ code: 'node-limit-exceeded', target: propTarget, message: `Too many children for '${propTarget}'.` })
      }
      const resolved: GenResolvedNode[] = []
      for (let i = 0; i < items.length && resolved.length < cap; i += 1) {
        const child = evalNodeExpr(items[i]!, ctx, depth + 1, `${pathId}.${i}`, insideSurface)
        if (child) resolved.push(child)
      }
      return { ok: true, value: resolved }
    }
    case 'array': {
      const itemSchema = schema.item ?? g.value()
      if (expr.kind !== 'array') {
        ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected array for '${propTarget}'.`, target: propTarget })
        return schema.optional ? { ok: true, value: undefined } : { ok: false, value: [] }
      }
      const cap = schema.max ?? MAX_GENERATIVE_NODES
      const out: unknown[] = []
      for (let i = 0; i < expr.items.length && out.length < cap; i += 1) {
        const itemRes = evalScalarOrData(
          expr.items[i]!,
          itemSchema,
          ctx,
          depth + 1,
          `${pathId}.${i}`,
          insideSurface,
          `${propTarget}[${i}]`,
        )
        if (itemRes.ok && itemRes.value !== undefined) out.push(itemRes.value)
        else if (!ctx.streaming) {
          ctx.diagnostics.push({ code: 'invalid-prop', target: propTarget, message: `Invalid item in '${propTarget}'.` })
        }
      }
      return { ok: true, value: out }
    }
    case 'object': {
      const shape = schema.shape ?? {}
      if (expr.kind !== 'object') {
        ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected object for '${propTarget}'.`, target: propTarget })
        return schema.optional ? { ok: true, value: undefined } : { ok: false, value: undefined }
      }
      const byKey = new Map<string, GenExpr>()
      for (const entry of expr.entries) {
        if (isSafeIdentifier(entry.key)) byKey.set(entry.key, entry.value)
      }
      const out: Record<string, unknown> = {}
      for (const key of Object.keys(shape)) {
        const fieldSchema = shape[key]!
        const res = evalScalarOrData(
          byKey.get(key),
          fieldSchema,
          ctx,
          depth + 1,
          `${pathId}.${key}`,
          insideSurface,
          `${propTarget}.${key}`,
        )
        if (!res.ok) {
          if (ctx.streaming && expr.partial) return { ok: false, value: undefined, pending: true }
          return { ok: false, value: undefined }
        }
        if (res.value !== undefined) out[key] = res.value
      }
      return { ok: true, value: out }
    }
    case 'record': {
      const valueSchema = schema.value ?? g.value()
      if (expr.kind !== 'object') {
        ctx.diagnostics.push({ code: 'invalid-prop', message: `Expected record object for '${propTarget}'.`, target: propTarget })
        return schema.optional ? { ok: true, value: undefined } : { ok: false, value: {} }
      }
      const out: Record<string, unknown> = {}
      for (const entry of expr.entries) {
        if (!isSafeIdentifier(entry.key)) continue
        const res = evalScalarOrData(
          entry.value,
          valueSchema,
          ctx,
          depth + 1,
          `${pathId}.${entry.key}`,
          insideSurface,
          `${propTarget}.${entry.key}`,
        )
        if (res.ok && res.value !== undefined) out[entry.key] = res.value
      }
      return { ok: true, value: out }
    }
  }
}

function evalCall<Out>(
  call: GenCallExpr,
  ctx: EvalContext<Out>,
  depth: number,
  nodeId: string,
  insideSurface: boolean,
): GenResolvedNode | null {
  if (depth > MAX_GENERATIVE_DEPTH) {
    ctx.diagnostics.push({
      code: 'depth-exceeded',
      message: `Maximum UI tree depth (${MAX_GENERATIVE_DEPTH}) exceeded at '${nodeId}'.`,
      target: nodeId,
    })
    return null
  }
  if (ctx.nodeCount >= MAX_GENERATIVE_NODES) {
    ctx.diagnostics.push({
      code: 'node-limit-exceeded',
      message: `Maximum UI node count (${MAX_GENERATIVE_NODES}) exceeded.`,
      target: nodeId,
    })
    return null
  }

  const part = isSafeIdentifier(call.name) ? ctx.library.parts.get(call.name) : undefined
  if (!part) {
    // While streaming, an unfinished call name at the tail should wait quietly if it matches a known prefix.
    if (
      ctx.streaming &&
      call.partial &&
      [...ctx.library.parts.keys()].some((known) => known.startsWith(call.name))
    ) {
      ctx.hasPending = true
      return { kind: 'pending', id: nodeId, ref: nodeId }
    }
    ctx.diagnostics.push({
      code: 'unknown-part',
      message: `Unknown component '${call.name}'.`,
      target: call.name,
    })
    return null
  }

  if (part.name === 'Form' && ctx.formFields) {
    ctx.diagnostics.push({ code: 'nested-form', target: nodeId, message: 'A form cannot contain another form.' })
    return null
  }

  ctx.nodeCount += 1

  if (call.partial && !ctx.streaming && !ctx.diagnostics.some(d => d.code === 'syntax-error')) {
    ctx.diagnostics.push({ code: 'syntax-error', target: nodeId, message: 'Incomplete component declaration.' })
  }
  const argMap = new Map<string, GenExpr>()
  const posOrder = part.positional ?? []
  for (let i = 0; i < call.positional.length && i < posOrder.length; i += 1) {
    const propName = posOrder[i]!
    argMap.set(propName, call.positional[i]!)
  }
  if (!ctx.streaming && call.positional.length > posOrder.length) {
    ctx.diagnostics.push({ code: 'invalid-prop', target: nodeId, message: `Too many arguments for '${part.name}'.` })
  }
  for (const named of call.named) {
    if (!isSafeIdentifier(named.key)) continue
    if (!ctx.streaming && (!Object.prototype.hasOwnProperty.call(part.props, named.key) || argMap.has(named.key))) {
      ctx.diagnostics.push({ code: 'invalid-prop', target: nodeId, message: `Unexpected or repeated argument '${named.key}'.` })
    }
    argMap.set(named.key, named.value)
  }

  // Pre-detect whether this call will establish a raised surface so children inherit `insideSurface`.
  const roleRaises = part.role === 'surface'
  const childInsideSurface = insideSurface || roleRaises

  // The field namespace follows the form through layouts and forward references.
  const resolvedProps: Record<string, unknown> = {}
  const parentFields = ctx.formFields
  if (part.name === 'Form') ctx.formFields = new Set()
  for (const propKey of Object.keys(part.props)) {
    const fieldSchema = part.props[propKey]!
    const res = evalScalarOrData(
      argMap.get(propKey),
      fieldSchema,
      ctx,
      depth,
      `${nodeId}.${propKey}`,
      childInsideSurface,
      `${part.name}.${propKey}`,
    )
    if (!res.ok) {
      ctx.formFields = parentFields
      if (ctx.streaming && (call.partial || res.pending)) {
        ctx.hasPending = true
        return { kind: 'pending', id: nodeId, ref: nodeId }
      }
      ctx.diagnostics.push({
        code: 'missing-prop',
        message: `Missing or invalid required prop '${part.name}.${propKey}'.`,
        target: `${part.name}.${propKey}`,
      })
      return null
    }
    if (res.value !== undefined) resolvedProps[propKey] = res.value
  }

  ctx.formFields = parentFields
  if (part.role === 'form' && 'name' in resolvedProps) {
    const name = resolvedProps.name
    if (typeof name !== 'string' || name.trim() !== name || !isSafeIdentifier(name) || parentFields?.has(name)) {
      ctx.diagnostics.push({ code: 'invalid-prop', target: nodeId, message: 'Field names must be safe, nonempty and unique within a form.' })
      return null
    }
    parentFields?.add(name)
  }
  if (part.name === 'ChoiceField' && Array.isArray(resolvedProps.options)) {
    const options = resolvedProps.options as readonly { readonly value?: unknown }[]
    const values = new Set(options.map((option) => option.value))
    if (values.has('') || !values.size || values.size !== options.length) {
      if (!ctx.streaming) ctx.diagnostics.push({ code: 'invalid-prop', target: nodeId, message: 'Choice values must be nonempty and unique.' })
      return null
    }
    // A vanished default must not count as a selection. Allow the person to choose again.
    if (!values.has(resolvedProps.defaultValue)) delete resolvedProps.defaultValue
    if (resolvedProps.multiple === true && Array.isArray(resolvedProps.defaultValues)) {
      const seen = new Set<string>()
      const cleaned: string[] = []
      for (const entry of resolvedProps.defaultValues) {
        if (typeof entry === 'string' && values.has(entry) && !seen.has(entry)) {
          seen.add(entry)
          cleaned.push(entry)
        }
      }
      resolvedProps.defaultValues = cleaned
    }
  }
  if (part.name === 'NumberField' || part.name === 'SliderField') {
    const min = typeof resolvedProps.min === 'number' && Number.isFinite(resolvedProps.min) ? resolvedProps.min : 0
    const max =
      typeof resolvedProps.max === 'number' && Number.isFinite(resolvedProps.max)
        ? resolvedProps.max
        : part.name === 'SliderField'
          ? 100
          : Number.MAX_SAFE_INTEGER
    if (min > max) {
      if (!ctx.streaming) {
        ctx.diagnostics.push({
          code: 'invalid-prop',
          target: nodeId,
          message: `${part.name} min (${min}) cannot exceed max (${max}).`,
        })
      }
      return null
    }
    if (typeof resolvedProps.defaultValue === 'number' && Number.isFinite(resolvedProps.defaultValue)) {
      resolvedProps.defaultValue = Math.min(max, Math.max(min, resolvedProps.defaultValue))
    }
  }
  if (part.name === 'DateField') {
    for (const key of ['defaultValue', 'min', 'max'] as const) {
      const val = resolvedProps[key]
      if (typeof val === 'string' && !isValidIsoDate(val)) delete resolvedProps[key]
    }
    if (typeof resolvedProps.min === 'string' && typeof resolvedProps.max === 'string' && resolvedProps.min > resolvedProps.max) {
      delete resolvedProps.min
      delete resolvedProps.max
    }
  }
  if (part.name === 'DateRangeField') {
    for (const key of ['defaultStart', 'defaultEnd', 'min', 'max'] as const) {
      const val = resolvedProps[key]
      if (typeof val === 'string' && !isValidIsoDate(val)) delete resolvedProps[key]
    }
    if (typeof resolvedProps.min === 'string' && typeof resolvedProps.max === 'string' && resolvedProps.min > resolvedProps.max) {
      delete resolvedProps.min
      delete resolvedProps.max
    }
    const start = typeof resolvedProps.defaultStart === 'string' ? resolvedProps.defaultStart : undefined
    const end = typeof resolvedProps.defaultEnd === 'string' ? resolvedProps.defaultEnd : undefined
    if (start !== undefined && end !== undefined) {
      const validOrder = resolvedProps.rangeUnit === 'nights' ? start < end : start <= end
      if (!validOrder) {
        delete resolvedProps.defaultStart
        delete resolvedProps.defaultEnd
      }
    }
  }
  if (part.name === 'ComparisonList') {
    const sides = resolvedProps.sides
    if (!ctx.streaming && (!Array.isArray(sides) || sides.length < 2 || sides.length > 3)) {
      ctx.diagnostics.push({
        code: 'invalid-prop',
        target: nodeId,
        message: 'ComparisonList requires 2 or 3 sides.',
      })
      return null
    }
  }
  if (part.name === 'Tabs') {
    const tabs = Array.isArray(resolvedProps.tabs)
      ? (resolvedProps.tabs as readonly { readonly id?: unknown }[])
      : []
    const ids = new Set<string>()
    let validTabs = tabs.length >= 1
    for (const tab of tabs) {
      const id = typeof tab?.id === 'string' ? tab.id : ''
      if (!id.trim() || ids.has(id)) {
        validTabs = false
        break
      }
      ids.add(id)
    }
    if (!validTabs && !ctx.streaming) {
      ctx.diagnostics.push({
        code: 'invalid-prop',
        target: nodeId,
        message: 'Tabs requires at least one tab with unique non-empty ids.',
      })
      return null
    }
    if (
      resolvedProps.defaultValue !== undefined &&
      (typeof resolvedProps.defaultValue !== 'string' || !ids.has(resolvedProps.defaultValue))
    ) {
      delete resolvedProps.defaultValue
    }
  }

  // Normalize surfaces, primary actions and choice counts.
  let flattenedSurface = false
  const raises = part.isRaisedSurface ? part.isRaisedSurface(resolvedProps) : roleRaises
  if (insideSurface && raises) {
    flattenedSurface = true
    ctx.diagnostics.push({
      code: 'r4-nested-surface',
      message: `Flattened nested surface '${part.name}' inside a raised card (R4).`,
      target: nodeId,
    })
  }

  let demotedPrimary = false
  const wantsPrimary = part.claimsPrimary ? part.claimsPrimary(resolvedProps) : false
  if (wantsPrimary) {
    if (ctx.primaryBudget.remaining > 0) {
      ctx.primaryBudget.remaining -= 1
    } else {
      demotedPrimary = true
      ctx.diagnostics.push({
        code: 'r3-extra-primary',
        message: `Demoted extra primary action on '${part.name}' so at most one solid primary stays in sight (R3).`,
        target: nodeId,
      })
    }
  }

  let compactedChoices = false
  const choices = part.choiceCount ? part.choiceCount(resolvedProps) : 0
  if (choices > MAX_PRIMARY_CHOICES) {
    compactedChoices = true
    ctx.diagnostics.push({
      code: 'adhd-choices-compacted',
      message: `Compacted ${choices} choices on '${part.name}' to avoid overloading working memory (max ${MAX_PRIMARY_CHOICES}).`,
      target: nodeId,
    })
  }

  return {
    kind: 'element',
    id: nodeId,
    part: part.name,
    props: resolvedProps,
    normalized: {
      ...(flattenedSurface ? { flattenedSurface: true } : {}),
      ...(demotedPrimary ? { demotedPrimary: true } : {}),
      ...(compactedChoices ? { compactedChoices: true } : {}),
    },
    ...(call.partial ? { partial: true } : {}),
  }
}

function evalNodeExpr<Out>(
  expr: GenExpr,
  ctx: EvalContext<Out>,
  depth: number,
  fallbackId: string,
  insideSurface: boolean,
): GenResolvedNode | null {
  if (expr.kind === 'call') {
    return evalCall(expr, ctx, depth, fallbackId, insideSurface)
  }
  if (expr.kind === 'ref') {
    const refName = expr.name
    if (!isSafeIdentifier(refName)) {
      ctx.diagnostics.push({ code: 'invalid-prop', target: fallbackId, message: 'Invalid component reference.' })
      return null
    }
    if (ctx.visiting.has(refName)) {
      ctx.diagnostics.push({
        code: 'cycle-detected',
        message: `Cyclic reference to '${refName}' was broken.`,
        target: refName,
      })
      return null
    }
    const targetCall = ctx.program.bindings.get(refName)
    if (!targetCall) {
      if (ctx.streaming) {
        ctx.hasPending = true
        return { kind: 'pending', id: refName, ref: refName }
      }
      ctx.diagnostics.push({
        code: 'unresolved-ref',
        message: `Unresolved binding reference '${refName}'.`,
        target: refName,
      })
      return null
    }
    ctx.visiting.add(refName)
    const resolved = evalCall(targetCall, ctx, depth, refName, insideSurface)
    ctx.visiting.delete(refName)
    return resolved
  }
  if (!ctx.streaming) {
    ctx.diagnostics.push({ code: 'invalid-prop', target: fallbackId, message: 'Expected a component or a reference.' })
  }
  return null
}

/** Parses and resolves a `sigrid-ui` string against `library` with layout normalization. */
export function resolveGenerativeTree<Out = unknown>(
  source: string,
  library: GenerativeLibrary<Out>,
  options?: ResolveGenerativeOptions,
): GenResolvedTree {
  const streaming = options?.streaming === true
  const program = parseGenerativeProgram(source, { streaming })
  const diagnostics: GenDiagnostic[] = [...program.diagnostics]

  if (!program.rootName) {
    const hasPending = streaming && (program.pendingBindings.size > 0 || source.trim().length > 0)
    return {
      root: null,
      streaming,
      hasPending,
      diagnostics,
    }
  }

  const ctx: EvalContext<Out> = {
    program,
    library,
    streaming,
    diagnostics,
    visiting: new Set<string>(),
    primaryBudget: { remaining: options?.allowSolidPrimary === false ? 0 : 1 },
    formFields: null,
    nodeCount: 0,
    hasPending: program.pendingBindings.size > 0,
  }

  const root = evalNodeExpr({ kind: 'ref', name: program.rootName }, ctx, 0, program.rootName, false)
  return {
    root,
    streaming,
    hasPending: streaming && (ctx.hasPending || (root?.kind === 'element' && root.partial === true)),
    diagnostics,
  }
}
