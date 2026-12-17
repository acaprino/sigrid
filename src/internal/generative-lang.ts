// Pure zero-dependency engine for Sigrid's streaming generative UI language (`sigrid-ui`), inspired by OpenUI Lang.
// Parses top-down variable bindings (`root = Column([summary, actions])`) and inline call expressions as tokens stream
// in, validates props against typed schemas without external libraries, enforces Sigrid's R1-R14 and ADHD-first layout
// invariants (no nested raised cards, one primary solid action per region, <= 5 visible primary choices), and builds
// the system prompt that teaches an LLM the allowed parts. Zero React and zero DOM imports (test/layers.test.ts).

/** Maximum input length parsed synchronously so a runaway stream cannot block the UI thread. */
export const MAX_GENERATIVE_CHARS = 65_536
/** Maximum nesting depth of resolved generative UI nodes. */
export const MAX_GENERATIVE_DEPTH = 16
/** Maximum total resolved nodes per generative UI tree. */
export const MAX_GENERATIVE_NODES = 256
/** Maximum primary choices shown at once as open cards or suggestion pills (ADHD flow rule #2). */
export const MAX_PRIMARY_CHOICES = 5
/** Default Markdown fence language tags recognized by `generativePlugin`. */
export const GENERATIVE_FENCE_LANGUAGES = ['sigrid-ui', 'sigrid'] as const

const FORBIDDEN_KEYS = new Set([
  '__proto__',
  'prototype',
  'constructor',
  'toString',
  'valueOf',
  'hasOwnProperty',
  'isPrototypeOf',
  'propertyIsEnumerable',
  'toLocaleString',
])

export const isSafeIdentifier = (name: string): boolean =>
  name.length > 0 && !FORBIDDEN_KEYS.has(name)

// ---------------------------------------------------------------------------
// AST & Diagnostics
// ---------------------------------------------------------------------------

export type GenDiagnosticCode =
  | 'input-truncated'
  | 'syntax-error'
  | 'unterminated-string'
  | 'unknown-part'
  | 'unresolved-ref'
  | 'cycle-detected'
  | 'depth-exceeded'
  | 'node-limit-exceeded'
  | 'missing-prop'
  | 'invalid-prop'
  | 'r3-extra-primary'
  | 'r4-nested-surface'
  | 'adhd-choices-compacted'

export type GenDiagnostic = {
  readonly code: GenDiagnosticCode
  readonly message: string
  readonly target?: string | undefined
}

export type GenNamedArg = {
  readonly key: string
  readonly value: GenExpr
}

export type GenCallExpr = {
  readonly kind: 'call'
  readonly name: string
  readonly positional: readonly GenExpr[]
  readonly named: readonly GenNamedArg[]
  readonly partial?: boolean | undefined
}

export type GenExpr =
  | { readonly kind: 'string'; readonly value: string; readonly partial?: boolean | undefined }
  | { readonly kind: 'number'; readonly value: number }
  | { readonly kind: 'boolean'; readonly value: boolean }
  | { readonly kind: 'null' }
  | { readonly kind: 'ref'; readonly name: string }
  | { readonly kind: 'array'; readonly items: readonly GenExpr[]; readonly partial?: boolean | undefined }
  | { readonly kind: 'object'; readonly entries: readonly GenNamedArg[]; readonly partial?: boolean | undefined }
  | GenCallExpr

export type GenProgram = {
  readonly rootName: string | null
  readonly bindings: ReadonlyMap<string, GenCallExpr>
  readonly pendingBindings: ReadonlySet<string>
  readonly order: readonly string[]
  readonly diagnostics: readonly GenDiagnostic[]
}

// ---------------------------------------------------------------------------
// Streaming Recursive-Descent Parser
// ---------------------------------------------------------------------------

const isIdentStart = (ch: string): boolean =>
  (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_' || ch === '$'

const isIdentPart = (ch: string): boolean =>
  isIdentStart(ch) || (ch >= '0' && ch <= '9') || ch === '-'

const isDigit = (ch: string): boolean => ch >= '0' && ch <= '9'

/** Strips a single outer Markdown ```sigrid-ui fence when raw fenced text is passed directly to `GenerativeSurface`. */
export function stripOuterFence(raw: string): string {
  const trimmed = raw.trimStart()
  const open = /^(?:`{3,}|~{3,})[ \t]*[^\n]*\n/.exec(trimmed)
  if (!open) return raw
  const body = trimmed.slice(open[0].length)
  const close = /\n[ \t]*(?:`{3,}|~{3,})[ \t]*$/.exec(body)
  return close ? body.slice(0, close.index) : body
}

class StreamParser {
  private readonly src: string
  private readonly len: number
  private readonly streaming: boolean
  private pos = 0
  readonly diagnostics: GenDiagnostic[] = []

  constructor(src: string, streaming: boolean) {
    this.src = src
    this.len = src.length
    this.streaming = streaming
  }

  eof(): boolean {
    return this.pos >= this.len
  }

  peek(offset = 0): string {
    return this.src[this.pos + offset] ?? ''
  }

  advance(count = 1): void {
    this.pos += count
  }

  /** Skips spaces, tabs, carriage returns, comments (`#` or `//`), and optional newlines. */
  skipTrivia(allowNewlines: boolean): void {
    while (this.pos < this.len) {
      const ch = this.src[this.pos]!
      if (ch === ' ' || ch === '\t' || ch === '\r') {
        this.pos += 1
      } else if (allowNewlines && (ch === '\n' || ch === ';')) {
        this.pos += 1
      } else if (ch === '#' || (ch === '/' && this.src[this.pos + 1] === '/')) {
        while (this.pos < this.len && this.src[this.pos] !== '\n') this.pos += 1
      } else if (ch === '/' && this.src[this.pos + 1] === '*') {
        this.pos += 2
        while (this.pos < this.len && !(this.src[this.pos] === '*' && this.src[this.pos + 1] === '/')) {
          this.pos += 1
        }
        if (this.pos < this.len) this.pos += 2
      } else {
        break
      }
    }
  }

  skipToLineEnd(): void {
    while (this.pos < this.len && this.src[this.pos] !== '\n') this.pos += 1
  }

  readIdentifier(): string {
    const start = this.pos
    if (this.pos < this.len && isIdentStart(this.src[this.pos]!)) {
      this.pos += 1
      while (this.pos < this.len && isIdentPart(this.src[this.pos]!)) this.pos += 1
    }
    return this.src.slice(start, this.pos)
  }

  readString(quote: '"' | "'"): GenExpr {
    this.pos += 1 // consume opening quote
    let out = ''
    while (this.pos < this.len) {
      const ch = this.src[this.pos]!
      if (ch === quote) {
        this.pos += 1
        return { kind: 'string', value: out }
      }
      if (ch === '\\') {
        if (this.pos + 1 >= this.len) {
          // Trailing incomplete escape at stream tail: hold back the lone backslash.
          this.pos += 1
          if (!this.streaming) {
            this.diagnostics.push({ code: 'unterminated-string', message: 'Unterminated string escape.' })
          }
          return { kind: 'string', value: out, partial: true }
        }
        const esc = this.src[this.pos + 1]!
        this.pos += 2
        if (esc === 'n') out += '\n'
        else if (esc === 'r') out += '\r'
        else if (esc === 't') out += '\t'
        else if (esc === '"' || esc === "'" || esc === '\\' || esc === '/') out += esc
        else if (esc === 'u') {
          const hex = this.src.slice(this.pos, this.pos + 4)
          if (/^[0-9a-fA-F]{4}$/.test(hex)) {
            out += String.fromCharCode(parseInt(hex, 16))
            this.pos += 4
          } else if (this.streaming && this.pos + 4 > this.len) {
            this.pos = this.len
            return { kind: 'string', value: out, partial: true }
          } else {
            out += 'u'
          }
        } else {
          out += esc
        }
        continue
      }
      out += ch
      this.pos += 1
    }
    if (!this.streaming) {
      this.diagnostics.push({ code: 'unterminated-string', message: 'Unterminated string literal.' })
    }
    return { kind: 'string', value: out, partial: true }
  }

  readNumber(): GenExpr | null {
    const start = this.pos
    if (this.src[this.pos] === '-') this.pos += 1
    let digits = 0
    while (this.pos < this.len && isDigit(this.src[this.pos]!)) {
      this.pos += 1
      digits += 1
    }
    if (this.pos < this.len && this.src[this.pos] === '.') {
      this.pos += 1
      while (this.pos < this.len && isDigit(this.src[this.pos]!)) {
        this.pos += 1
        digits += 1
      }
    }
    if (digits === 0) {
      this.pos = start
      return null
    }
    if (this.pos < this.len && (this.src[this.pos] === 'e' || this.src[this.pos] === 'E')) {
      const expStart = this.pos
      this.pos += 1
      if (this.pos < this.len && (this.src[this.pos] === '+' || this.src[this.pos] === '-')) this.pos += 1
      let expDigits = 0
      while (this.pos < this.len && isDigit(this.src[this.pos]!)) {
        this.pos += 1
        expDigits += 1
      }
      if (expDigits === 0) this.pos = expStart
    }
    const parsed = Number(this.src.slice(start, this.pos))
    return Number.isFinite(parsed) ? { kind: 'number', value: parsed } : null
  }

  readArray(depth: number): GenExpr {
    this.pos += 1 // consume `[`
    const items: GenExpr[] = []
    while (this.pos < this.len) {
      this.skipTrivia(true)
      if (this.eof()) return { kind: 'array', items, partial: true }
      const ch = this.peek()
      if (ch === ']') {
        this.pos += 1
        return { kind: 'array', items }
      }
      if (ch === ',') {
        this.pos += 1
        continue
      }
      const before = this.pos
      const expr = this.readExpr(depth + 1)
      if (!expr) {
        if (this.eof()) return { kind: 'array', items, partial: true }
        if (this.pos === before) this.pos += 1
        continue
      }
      items.push(expr)
      this.skipTrivia(true)
      if (this.peek() === ',') this.pos += 1
    }
    if (!this.streaming) {
      this.diagnostics.push({ code: 'syntax-error', message: 'Unclosed array `[`.' })
    }
    return { kind: 'array', items, partial: true }
  }

  readObject(depth: number): GenExpr {
    this.pos += 1 // consume `{`
    const entries: GenNamedArg[] = []
    while (this.pos < this.len) {
      this.skipTrivia(true)
      if (this.eof()) return { kind: 'object', entries, partial: true }
      const ch = this.peek()
      if (ch === '}') {
        this.pos += 1
        return { kind: 'object', entries }
      }
      if (ch === ',') {
        this.pos += 1
        continue
      }
      let key = ''
      if (ch === '"' || ch === "'") {
        const str = this.readString(ch)
        if (str.kind === 'string') {
          if (str.partial) return { kind: 'object', entries, partial: true }
          key = str.value
        }
      } else if (isIdentStart(ch)) {
        key = this.readIdentifier()
      } else {
        this.pos += 1
        continue
      }
      this.skipTrivia(true)
      if (this.eof()) return { kind: 'object', entries, partial: true }
      const sep = this.peek()
      if (sep !== ':' && sep !== '=') {
        if (!this.streaming) {
          this.diagnostics.push({ code: 'syntax-error', message: `Expected ':' in object after '${key}'.` })
        }
        continue
      }
      this.pos += 1
      this.skipTrivia(true)
      if (this.eof()) return { kind: 'object', entries, partial: true }
      const value = this.readExpr(depth + 1)
      if (!value) {
        if (this.eof()) return { kind: 'object', entries, partial: true }
        continue
      }
      if (isSafeIdentifier(key)) entries.push({ key, value })
      this.skipTrivia(true)
      if (this.peek() === ',') this.pos += 1
    }
    if (!this.streaming) {
      this.diagnostics.push({ code: 'syntax-error', message: 'Unclosed object `{`.' })
    }
    return { kind: 'object', entries, partial: true }
  }

  readCall(name: string, depth: number): GenCallExpr {
    this.pos += 1 // consume `(`
    const positional: GenExpr[] = []
    const named: GenNamedArg[] = []
    while (this.pos < this.len) {
      this.skipTrivia(true)
      if (this.eof()) return { kind: 'call', name, positional, named, partial: true }
      const ch = this.peek()
      if (ch === ')') {
        this.pos += 1
        return { kind: 'call', name, positional, named }
      }
      if (ch === ',') {
        this.pos += 1
        continue
      }
      // Look ahead for `key = expr` or `key: expr`.
      if (isIdentStart(ch)) {
        const saved = this.pos
        const ident = this.readIdentifier()
        this.skipTrivia(true)
        const next = this.peek()
        if ((next === '=' && this.peek(1) !== '=') || next === ':') {
          this.pos += 1
          this.skipTrivia(true)
          if (this.eof()) {
            return { kind: 'call', name, positional, named, partial: true }
          }
          const val = this.readExpr(depth + 1)
          if (!val) {
            if (this.eof()) return { kind: 'call', name, positional, named, partial: true }
          } else if (isSafeIdentifier(ident)) {
            named.push({ key: ident, value: val })
          }
          this.skipTrivia(true)
          if (this.peek() === ',') this.pos += 1
          continue
        }
        this.pos = saved
      }
      const before = this.pos
      const expr = this.readExpr(depth + 1)
      if (!expr) {
        if (this.eof()) return { kind: 'call', name, positional, named, partial: true }
        if (this.pos === before) this.pos += 1
        continue
      }
      positional.push(expr)
      this.skipTrivia(true)
      if (this.peek() === ',') this.pos += 1
    }
    if (!this.streaming) {
      this.diagnostics.push({ code: 'syntax-error', message: `Unclosed call '${name}('` })
    }
    return { kind: 'call', name, positional, named, partial: true }
  }

  readExpr(depth: number): GenExpr | null {
    if (depth > MAX_GENERATIVE_DEPTH + 4) {
      this.diagnostics.push({ code: 'depth-exceeded', message: 'Expression nesting limit exceeded.' })
      this.skipToLineEnd()
      return null
    }
    this.skipTrivia(true)
    if (this.eof()) return null
    const ch = this.peek()
    if (ch === '"' || ch === "'") return this.readString(ch)
    if (ch === '[') return this.readArray(depth)
    if (ch === '{') return this.readObject(depth)
    if (ch === '-' || isDigit(ch)) {
      const num = this.readNumber()
      if (num) return num
    }
    if (isIdentStart(ch)) {
      const ident = this.readIdentifier()
      this.skipTrivia(false)
      if (this.peek() === '(') {
        return this.readCall(ident, depth)
      }
      if (ident === 'true') return { kind: 'boolean', value: true }
      if (ident === 'false') return { kind: 'boolean', value: false }
      if (ident === 'null') return { kind: 'null' }
      return { kind: 'ref', name: ident }
    }
    return null
  }
}

/** Parses a complete or mid-stream `sigrid-ui` program into top-level variable bindings and diagnostics. */
export function parseGenerativeProgram(
  rawSource: string,
  options?: { readonly streaming?: boolean | undefined },
): GenProgram {
  const streaming = options?.streaming === true
  const diagnostics: GenDiagnostic[] = []
  let source = rawSource
  if (source.length > MAX_GENERATIVE_CHARS) {
    source = source.slice(0, MAX_GENERATIVE_CHARS)
    diagnostics.push({
      code: 'input-truncated',
      message: `Generative UI input exceeded ${MAX_GENERATIVE_CHARS} characters and was truncated.`,
    })
  }
  const clean = stripOuterFence(source)
  const parser = new StreamParser(clean, streaming)
  const bindings = new Map<string, GenCallExpr>()
  const pendingBindings = new Set<string>()
  const order: string[] = []
  let rootName: string | null = null

  while (!parser.eof()) {
    parser.skipTrivia(true)
    if (parser.eof()) break
    const ch = parser.peek()
    if (!isIdentStart(ch)) {
      if (!streaming) {
        diagnostics.push({ code: 'syntax-error', message: `Unexpected character '${ch}' at statement start.` })
      }
      parser.skipToLineEnd()
      continue
    }
    const ident = parser.readIdentifier()
    parser.skipTrivia(false)
    if (parser.eof()) {
      if (streaming && isSafeIdentifier(ident) && !bindings.has(ident)) {
        pendingBindings.add(ident)
      }
      break
    }
    const next = parser.peek()
    if (next === '(') {
      // Bare top-level call (`Column([...])`) acts as `root` when `root` has not been declared yet.
      const call = parser.readCall(ident, 0)
      if (!bindings.has('root')) {
        bindings.set('root', call)
        order.push('root')
        rootName ??= 'root'
      }
      continue
    }
    if (next === '=' && parser.peek(1) !== '=') {
      parser.advance(1)
      parser.skipTrivia(false)
      if (parser.eof()) {
        if (streaming && isSafeIdentifier(ident)) pendingBindings.add(ident)
        break
      }
      const rhs = parser.readExpr(0)
      if (!rhs) {
        if (streaming && isSafeIdentifier(ident)) pendingBindings.add(ident)
        else parser.skipToLineEnd()
        continue
      }
      if (rhs.kind === 'call') {
        if (isSafeIdentifier(ident)) {
          if (!bindings.has(ident)) order.push(ident)
          bindings.set(ident, rhs)
          pendingBindings.delete(ident)
          if (ident === 'root' || rootName === null) {
            if (ident === 'root') rootName = 'root'
            else rootName ??= ident
          }
        }
      } else if (streaming && rhs.kind === 'ref') {
        // Mid-stream `m1 = Metr` before `(` arrives.
        if (isSafeIdentifier(ident)) pendingBindings.add(ident)
      } else if (!streaming) {
        diagnostics.push({
          code: 'syntax-error',
          message: `Binding '${ident}' must be assigned a component call.`,
          target: ident,
        })
      }
      continue
    }
    if (!streaming) {
      diagnostics.push({
        code: 'syntax-error',
        message: `Expected '=' after '${ident}'.`,
        target: ident,
      })
    }
    parser.skipToLineEnd()
  }

  diagnostics.push(...parser.diagnostics)
  if (bindings.has('root')) rootName = 'root'

  return {
    rootName,
    bindings,
    pendingBindings,
    order,
    diagnostics,
  }
}

// ---------------------------------------------------------------------------
// Zero-Dependency Schema Builder (`g`)
// ---------------------------------------------------------------------------

export type GenFieldKind =
  | 'string'
  | 'number'
  | 'boolean'
  | 'enum'
  | 'value'
  | 'node'
  | 'nodes'
  | 'array'
  | 'object'
  | 'record'

export interface GenFieldSchema<Out = unknown> {
  readonly type: GenFieldKind
  readonly optional?: boolean | undefined
  readonly description?: string | undefined
  readonly defaultValue?: Out | undefined
  readonly min?: number | undefined
  readonly max?: number | undefined
  readonly values?: readonly string[] | undefined
  readonly item?: GenFieldSchema | undefined
  readonly shape?: Readonly<Record<string, GenFieldSchema>> | undefined
  readonly value?: GenFieldSchema | undefined
  readonly __out?: Out
}

export type GenShape = Readonly<Record<string, GenFieldSchema>>

type RawOut<S> = S extends GenFieldSchema<infer O> ? O : unknown

export type InferGenField<S extends GenFieldSchema> = S extends { readonly optional: true }
  ? RawOut<S> | undefined
  : RawOut<S>

export type InferGenShape<Shape extends GenShape> = {
  readonly [K in keyof Shape as Shape[K] extends { readonly optional: true } ? never : K]: RawOut<Shape[K]>
} & {
  readonly [K in keyof Shape as Shape[K] extends { readonly optional: true } ? K : never]?:
    | RawOut<Shape[K]>
    | undefined
}

function withOptional<Out>(
  schema: GenFieldSchema<Out>,
  description?: string,
): GenFieldSchema<Out> & { readonly optional: true } {
  return {
    ...schema,
    optional: true as const,
    ...(description !== undefined ? { description } : {}),
  }
}

/** Zero-dependency typed field schemas for `defineGenerativePart`. */
export const g = {
  string: (options?: { readonly description?: string; readonly default?: string }): GenFieldSchema<string> => ({
    type: 'string',
    description: options?.description,
    defaultValue: options?.default,
    ...(options?.default !== undefined ? { optional: true } : {}),
  }),
  number: (options?: {
    readonly description?: string
    readonly min?: number
    readonly max?: number
    readonly default?: number
  }): GenFieldSchema<number> => ({
    type: 'number',
    description: options?.description,
    min: options?.min,
    max: options?.max,
    defaultValue: options?.default,
    ...(options?.default !== undefined ? { optional: true } : {}),
  }),
  boolean: (options?: { readonly description?: string; readonly default?: boolean }): GenFieldSchema<boolean> => ({
    type: 'boolean',
    description: options?.description,
    defaultValue: options?.default,
    ...(options?.default !== undefined ? { optional: true } : {}),
  }),
  value: (options?: {
    readonly description?: string
    readonly default?: string | number
  }): GenFieldSchema<string | number> => ({
    type: 'value',
    description: options?.description,
    defaultValue: options?.default,
    ...(options?.default !== undefined ? { optional: true } : {}),
  }),
  enum: <const T extends string>(
    values: readonly T[],
    options?: { readonly description?: string; readonly default?: T },
  ): GenFieldSchema<T> => ({
    type: 'enum',
    values,
    description: options?.description,
    defaultValue: options?.default,
    ...(options?.default !== undefined ? { optional: true } : {}),
  }),
  node: (options?: { readonly description?: string }): GenFieldSchema<GenResolvedNode | null> => ({
    type: 'node',
    description: options?.description,
  }),
  nodes: (options?: { readonly description?: string; readonly max?: number }): GenFieldSchema<readonly GenResolvedNode[]> => ({
    type: 'nodes',
    description: options?.description,
    max: options?.max,
  }),
  array: <Item extends GenFieldSchema>(
    item: Item,
    options?: { readonly description?: string; readonly max?: number },
  ): GenFieldSchema<readonly InferGenField<Item>[]> => ({
    type: 'array',
    item,
    description: options?.description,
    max: options?.max,
  }),
  object: <Shape extends GenShape>(
    shape: Shape,
    options?: { readonly description?: string },
  ): GenFieldSchema<InferGenShape<Shape>> => ({
    type: 'object',
    shape,
    description: options?.description,
  }),
  record: <Val extends GenFieldSchema>(
    value: Val,
    options?: { readonly description?: string },
  ): GenFieldSchema<Readonly<Record<string, InferGenField<Val>>>> => ({
    type: 'record',
    value,
    description: options?.description,
  }),
  optional: withOptional,
} as const

// ---------------------------------------------------------------------------
// Part & Library Definitions
// ---------------------------------------------------------------------------

/** Semantic role used by the R1-R14 normalizer and system prompt organizer. */
export type GenerativePartRole = 'layout' | 'surface' | 'content' | 'form' | 'action'

export type GenNormalization = {
  /** R4: nested raised surface (`Card` or `Metric` inside a `Card`) was flattened to keep one clean elevation. */
  readonly flattenedSurface?: boolean | undefined
  /** R3: extra primary solid action in the same region was demoted so at most one solid action stays in sight. */
  readonly demotedPrimary?: boolean | undefined
  /** ADHD rule #2: >5 choices were compacted so working memory is never overloaded. */
  readonly compactedChoices?: boolean | undefined
}

export type GenResolvedElement = {
  readonly kind: 'element'
  readonly id: string
  readonly part: string
  readonly props: Readonly<Record<string, unknown>>
  readonly normalized: GenNormalization
  readonly partial?: boolean | undefined
}

export type GenPendingNode = {
  readonly kind: 'pending'
  readonly id: string
  readonly ref: string
}

export type GenResolvedNode = GenResolvedElement | GenPendingNode

export type GenResolvedTree = {
  readonly root: GenResolvedNode | null
  readonly streaming: boolean
  readonly hasPending: boolean
  readonly diagnostics: readonly GenDiagnostic[]
}

/** Payload emitted through `GenerativeSurface onAction` when the user triggers a button, row, or form. */
export type GenerativeActionEvent = {
  /** Semantic action identifier chosen by the model or part (e.g. `"invoice.approve"`). */
  readonly intent: string
  /** Form field values or button payload accompanying the action. */
  readonly values: Readonly<Record<string, unknown>>
  /** Component part name that triggered the action (`"Button"`, `"Form"`, `"ItemList"`, `"Suggestions"`). */
  readonly part: string
  /** Stable resolved node id in the generative tree. */
  readonly nodeId: string
  /** True when the user explicitly confirmed the action through Sigrid's `ConfirmDialog`. */
  readonly confirmed?: boolean | undefined
}

export type GenerativeRenderHelpers<Out> = {
  readonly renderNode: (node: GenResolvedNode | null | undefined) => Out
  readonly renderNodes: (nodes: readonly GenResolvedNode[] | undefined) => Out
  readonly triggerAction: (action: {
    readonly intent: string
    readonly values?: Readonly<Record<string, unknown>> | undefined
    readonly confirm?:
      | {
          readonly title: string
          readonly description?: string | undefined
          readonly confirmLabel: string
          readonly destructive?: boolean | undefined
        }
      | undefined
  }) => void
  readonly insideSurface: boolean
  readonly streaming: boolean
  readonly animated?: boolean | undefined
}

export type GenerativePartSpec<Shape extends GenShape = GenShape, Out = unknown> = {
  readonly name: string
  readonly description: string
  readonly role: GenerativePartRole
  readonly props: Shape
  /** Ordered prop names mapped from positional call arguments (`Column([a, b])` -> `children`). */
  readonly positional?: readonly (keyof Shape & string)[] | undefined
  /** Whether this part requests a primary solid button budget when `primary` / `submit` is active. */
  readonly claimsPrimary?: ((props: InferGenShape<Shape>) => boolean) | undefined
  /** Whether this part establishes a raised surface (`Card`, raised `Metric`) subject to R4 nesting checks. */
  readonly isRaisedSurface?: ((props: InferGenShape<Shape>) => boolean) | undefined
  /** Optional choice-count extractor for ADHD <= 5 choice compaction (`ChoiceCards`, `Suggestions`). */
  readonly choiceCount?: ((props: InferGenShape<Shape>) => number) | undefined
  readonly render: (ctx: {
    readonly id: string
    readonly props: InferGenShape<Shape>
    readonly normalized: GenNormalization
    readonly helpers: GenerativeRenderHelpers<Out>
  }) => Out
}

export type AnyGenerativePart<Out = unknown> = {
  readonly name: string
  readonly description: string
  readonly role: GenerativePartRole
  readonly props: GenShape
  readonly positional?: readonly string[] | undefined
  readonly claimsPrimary?: ((props: Readonly<Record<string, unknown>>) => boolean) | undefined
  readonly isRaisedSurface?: ((props: Readonly<Record<string, unknown>>) => boolean) | undefined
  readonly choiceCount?: ((props: Readonly<Record<string, unknown>>) => number) | undefined
  readonly render: (ctx: {
    readonly id: string
    readonly props: Readonly<Record<string, unknown>>
    readonly normalized: GenNormalization
    readonly helpers: GenerativeRenderHelpers<Out>
  }) => Out
}

/** Declares one typed Sigrid component mapping for the generative UI runtime. */
export function defineGenerativePart<Shape extends GenShape, Out = unknown>(
  spec: GenerativePartSpec<Shape, Out>,
): AnyGenerativePart<Out> {
  return {
    name: spec.name,
    description: spec.description,
    role: spec.role,
    props: spec.props,
    positional: spec.positional,
    claimsPrimary: spec.claimsPrimary
      ? (raw) => spec.claimsPrimary!(raw as InferGenShape<Shape>)
      : undefined,
    isRaisedSurface: spec.isRaisedSurface
      ? (raw) => spec.isRaisedSurface!(raw as InferGenShape<Shape>)
      : undefined,
    choiceCount: spec.choiceCount
      ? (raw) => spec.choiceCount!(raw as InferGenShape<Shape>)
      : undefined,
    render: (ctx) =>
      spec.render({
        id: ctx.id,
        props: ctx.props as InferGenShape<Shape>,
        normalized: ctx.normalized,
        helpers: ctx.helpers,
      }),
  }
}

export type GenerativePromptOptions = {
  /** `'fenced'` instructs the model to wrap UI blocks in ```sigrid-ui fences; `'standalone'` outputs raw statements. */
  readonly mode?: 'standalone' | 'fenced' | undefined
  /** Fence language name advertised in `'fenced'` mode (default `'sigrid-ui'`). */
  readonly fenceLanguage?: string | undefined
  /** Extra application-specific domain or intent instructions appended at the end. */
  readonly instructions?: string | undefined
}

export type GenerativeLibrary<Out = unknown> = {
  readonly parts: ReadonlyMap<string, AnyGenerativePart<Out>>
  readonly partList: readonly AnyGenerativePart<Out>[]
  readonly root?: string | undefined
  /** Builds a compact LLM system prompt describing the `sigrid-ui` syntax, registered parts, and R1-R14 rules. */
  readonly prompt: (options?: GenerativePromptOptions) => string
}

/** Assembles a generative component library from a list or record of `defineGenerativePart` definitions. */
export function createGenerativeLibrary<Out = unknown>(config: {
  readonly parts: readonly AnyGenerativePart<Out>[] | Readonly<Record<string, AnyGenerativePart<Out>>>
  readonly root?: string | undefined
}): GenerativeLibrary<Out> {
  const list = Array.isArray(config.parts)
    ? (config.parts as readonly AnyGenerativePart<Out>[])
    : (Object.values(config.parts) as AnyGenerativePart<Out>[])
  const map = new Map<string, AnyGenerativePart<Out>>()
  for (const part of list) {
    if (isSafeIdentifier(part.name)) map.set(part.name, part)
  }
  const library: GenerativeLibrary<Out> = {
    parts: map,
    partList: [...map.values()],
    root: config.root,
    prompt: (options) => generativePrompt(library, options),
  }
  return library
}

/** Returns a new library adding or overriding parts on top of `base` (for example, registering `/chart` parts). */
export function extendGenerativeLibrary<Out = unknown>(
  base: GenerativeLibrary<Out>,
  extra: readonly AnyGenerativePart<Out>[] | Readonly<Record<string, AnyGenerativePart<Out>>>,
): GenerativeLibrary<Out> {
  const additions = Array.isArray(extra)
    ? (extra as readonly AnyGenerativePart<Out>[])
    : (Object.values(extra) as AnyGenerativePart<Out>[])
  const merged = new Map(base.parts)
  for (const part of additions) {
    if (isSafeIdentifier(part.name)) merged.set(part.name, part)
  }
  return createGenerativeLibrary({ parts: [...merged.values()], root: base.root })
}

// ---------------------------------------------------------------------------
// Tree Evaluation & R1-R14 Guardrail Normalizer
// ---------------------------------------------------------------------------

export type ResolveGenerativeOptions = {
  readonly streaming?: boolean | undefined
  /** Whether the root region may render one solid primary button. False when inline inside `Chat` (`PromptInput` owns primary). */
  readonly allowSolidPrimary?: boolean | undefined
}

type EvalContext<Out> = {
  readonly program: GenProgram
  readonly library: GenerativeLibrary<Out>
  readonly streaming: boolean
  readonly diagnostics: GenDiagnostic[]
  readonly visiting: Set<string>
  readonly primaryBudget: { remaining: number }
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

  ctx.nodeCount += 1

  const argMap = new Map<string, GenExpr>()
  const posOrder = part.positional ?? []
  for (let i = 0; i < call.positional.length && i < posOrder.length; i += 1) {
    const propName = posOrder[i]!
    argMap.set(propName, call.positional[i]!)
  }
  for (const named of call.named) {
    if (isSafeIdentifier(named.key)) argMap.set(named.key, named.value)
  }

  // Pre-detect whether this call will establish a raised surface so children inherit `insideSurface`.
  const roleRaises = part.role === 'surface'
  const childInsideSurface = insideSurface || roleRaises

  const resolvedProps: Record<string, unknown> = {}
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

  // Apply R1-R14 and ADHD structural guardrails deterministically.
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
    if (!isSafeIdentifier(refName)) return null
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
  return null
}

/** Parses and resolves a `sigrid-ui` string against `library` with R1-R14 and ADHD normalization. */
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
    nodeCount: 0,
    hasPending: program.pendingBindings.size > 0,
  }

  const root = evalNodeExpr({ kind: 'ref', name: program.rootName }, ctx, 0, program.rootName, false)
  return {
    root,
    streaming,
    hasPending: ctx.hasPending || (root?.kind === 'element' && root.partial === true),
    diagnostics,
  }
}

// ---------------------------------------------------------------------------
// System Prompt Generator (`library.prompt()`)
// ---------------------------------------------------------------------------

function formatFieldType(schema: GenFieldSchema): string {
  switch (schema.type) {
    case 'string':
      return 'string'
    case 'number':
      return 'number'
    case 'boolean':
      return 'boolean'
    case 'value':
      return 'string | number'
    case 'enum':
      return (schema.values ?? []).map((v) => `"${v}"`).join(' | ')
    case 'node':
      return 'Node'
    case 'nodes':
      return 'Node[]'
    case 'array':
      return `${formatFieldType(schema.item ?? g.value())}[]`
    case 'object': {
      const shape = schema.shape ?? {}
      const entries = Object.entries(shape).map(([k, s]) => `${k}${s.optional ? '?' : ''}: ${formatFieldType(s)}`)
      return `{ ${entries.join(', ')} }`
    }
    case 'record':
      return `Record<string, ${formatFieldType(schema.value ?? g.value())}>`
  }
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
      '1. Declare `root = ...` first using forward references so the UI streams progressively top-to-bottom:',
      '   root = Column([summary, list, actions])',
      '   summary = Grid([m1, m2])',
      '   m1 = Metric(label="Revenue", value="€4,800", delta="+12%", direction="up")',
      '2. Every binding is `name = Component(positional..., key=value)`. Strings use double quotes `"..."`; arrays use `[...]`; objects use `{ key: value }`.',
      '3. Never emit HTML, CSS classes, or executable code.',
    ].join('\n'),
  )

  sections.push(
    [
      '## Sigrid design & ADHD rules',
      '- Keep at most ONE primary action per view; leave secondary actions neutral.',
      '- Never nest a `Card` inside another `Card`: group inside cards with `Column`, `Section`, or `Separator`.',
      '- Keep at most 5 primary choices visible at once.',
      '- Write concise, concrete labels and verb-first action buttons (never "OK" or "Yes").',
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
