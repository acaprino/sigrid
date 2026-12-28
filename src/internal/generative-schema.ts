// Public schema, part and library contracts shared by the pure resolver and the React renderer.
import { isSafeIdentifier, type GenDiagnostic } from './generative-parser'
import { generativePrompt } from './generative-prompt'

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
  readonly nullable?: boolean | undefined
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

type RawOut<S> = S extends GenFieldSchema<infer O>
  ? S extends { readonly nullable: true }
    ? O | null
    : O
  : unknown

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

function withNullable<Out>(
  schema: GenFieldSchema<Out>,
  description?: string,
): GenFieldSchema<Out | null> {
  return {
    ...schema,
    nullable: true as const,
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
  nullable: withNullable,
} as const

// ---------------------------------------------------------------------------
// Part & Library Definitions
// ---------------------------------------------------------------------------

/** Semantic role used for layout corrections and component groups in the system prompt. */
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
  /** Whether this intent may be offered now. Custom triggers should disable themselves when this returns false. */
  readonly canTrigger: (intent: string) => boolean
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
  /** Builds a compact LLM system prompt describing the `sigrid-ui` syntax, registered parts, and layout rules. */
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
