// Streaming tokenizer and parser for top-down Sigrid programs. This module has no React or DOM dependency.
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
  name.length > 0 && !FORBIDDEN_KEYS.has(name) && !Object.prototype.hasOwnProperty.call(Object.prototype, name)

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
  | 'nested-form'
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
    if (!this.streaming) {
      this.diagnostics.push({ code: 'syntax-error', message: `Expected a value before '${ch}'.` })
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
      if (streaming && isSafeIdentifier(ident)) pendingBindings.add(ident)
      else if (!streaming) diagnostics.push({ code: 'syntax-error', message: `Incomplete binding '${ident}'.`, target: ident })
      break
    }
    const next = parser.peek()
    if (next === '(') {
      // Bare top-level call (`Column([...])`) acts as `root` when `root` has not been declared yet.
      const call = parser.readCall(ident, 0)
      if (!bindings.has('root')) {
        bindings.set('root', call)
        order.push('root')
        rootName = 'root'
      } else if (!streaming) {
        diagnostics.push({ code: 'syntax-error', message: 'A program can only have one root.' })
      }
      continue
    }
    if (next === '=' && parser.peek(1) !== '=') {
      parser.advance(1)
      parser.skipTrivia(false)
      const rhs = parser.eof() ? null : parser.readExpr(0)
      if (!rhs) {
        if (streaming && isSafeIdentifier(ident)) pendingBindings.add(ident)
        else {
          diagnostics.push({ code: 'syntax-error', message: `Missing call for '${ident}'.`, target: ident })
          parser.skipToLineEnd()
        }
        continue
      }
      if (rhs.kind === 'call') {
        if (isSafeIdentifier(ident)) {
          if (!bindings.has(ident)) order.push(ident)
          else if (!streaming) diagnostics.push({ code: 'syntax-error', message: `Duplicate binding '${ident}'.`, target: ident })
          bindings.set(ident, rhs)
          pendingBindings.delete(ident)
          rootName ??= ident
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

  if (!streaming) {
    for (const [name, call] of bindings) {
      if (call.partial) diagnostics.push({ code: 'syntax-error', message: `Incomplete binding '${name}'.`, target: name })
    }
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
