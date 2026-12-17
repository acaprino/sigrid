// Render resolved Sigrid programs as standalone panels or inline Markdown fences.
import * as React from 'react'
import type { MarkdownPlugin } from '../internal/markdown'
import {
  GENERATIVE_FENCE_LANGUAGES, resolveGenerativeTree, type GenDiagnostic, type GenResolvedNode,
  type GenerativeLibrary, type GenerativeRenderHelpers,
} from '../internal/generative-lang'
import { cn } from '../lib/utils'
import { useWords } from '../words'
import { Button } from '../primitives/button'
import { Card } from '../primitives/card'
import { Column, Text } from '../primitives/layout'
import { Loading, Skeleton } from '../primitives/skeleton'
import { ConfirmDialog } from '../components/confirm-dialog'
import { Note } from '../components/note'
import { SIGRID_GENERATIVE } from './generative-preset'
import { useGenerativeActions, type GenerativeActionOptions } from './generative-actions'

export type GenerativeSurfaceProps = GenerativeActionOptions & {
  /** Streamed or completed `sigrid-ui` program text (`root = Column([...])`). */
  readonly code: string
  /** True while tokens are arriving. Inputs and actions remain disabled until a complete program resolves. */
  readonly streaming?: boolean | undefined
  /** Component library allowed for this surface. Defaults to `SIGRID_GENERATIVE`. */
  readonly library?: GenerativeLibrary<React.ReactNode> | undefined
  /** Receives parser, schema, and layout normalization diagnostics whenever the resolved tree changes. */
  readonly onDiagnostics?: ((diagnostics: readonly GenDiagnostic[]) => void) | undefined
  /**
   * Inline mode for surfaces embedded inside `Chat` or `MarkdownBlocks` messages: omits `[data-primary-region]` and
   * demotes solid primary buttons to `secondary` so `PromptInput` remains the chat screen's single solid action (R3).
   */
  readonly inline?: boolean | undefined
  /** Accessible region label when standalone (`role="region"`). Defaults to `words.generative.label`. */
  readonly 'aria-label'?: string | undefined
  /** Optional fallback node (such as `MarkdownPlugin`'s `source` code box) offered under a toggle when `code` cannot be drawn. */
  readonly fallback?: React.ReactNode
  /** Motion override passed to interactive Sigrid controls and `ConfirmDialog`. Absent: inherits `MotionProvider`. */
  readonly animated?: boolean | undefined
  readonly className?: string | undefined
}

// Layout repairs are safe to display. Structural or schema errors cannot authorize an action.
function isBlocking({ code }: GenDiagnostic) {
  return code !== 'r3-extra-primary' && code !== 'r4-nested-surface' && code !== 'adhd-choices-compacted'
}

/** Render a Sigrid program progressively. Only a complete, valid program can send actions. */
export function GenerativeSurface(props: GenerativeSurfaceProps) {
  // Streaming frames share the same tree. A new complete program owns fresh form values and dialogs.
  return <SurfaceSession key={props.streaming ? 'stream' : 'complete:' + props.code} {...props} />
}

function SurfaceSession({
  code,
  streaming = false,
  library = SIGRID_GENERATIVE,
  onAction,
  actions,
  onDiagnostics,
  inline = false,
  'aria-label': ariaLabel,
  fallback,
  animated,
  className,
}: GenerativeSurfaceProps) {
  const words = useWords()
  const [showFallbackSource, setShowFallbackSource] = React.useState(false)
  const tree = React.useMemo(
    () =>
      resolveGenerativeTree(code, library, {
        streaming,
        allowSolidPrimary: !inline,
      }),
    [code, library, streaming, inline],
  )

  React.useEffect(() => {
    onDiagnostics?.(tree.diagnostics)
  }, [onDiagnostics, tree.diagnostics])

  const invalid = !streaming && (!tree.root || tree.hasPending || tree.diagnostics.some(isBlocking))
  const state = streaming ? 'streaming' : invalid ? 'invalid' : 'ready'
  const action = useGenerativeActions({ actions, onAction }, state === 'ready')
  const question = action.pending?.confirm

  function drawNode(node: GenResolvedNode | null | undefined, insideSurface: boolean): React.ReactNode {
    if (!node) return null
    if (node.kind === 'pending') {
      return (
        <div key={node.id} data-slot="generative-pending" data-ref={node.ref}>
          <Loading label={words.generative.streaming}>
            <Column gap="xs">
              <Skeleton width="72%" line />
              <Skeleton width="48%" line />
            </Column>
          </Loading>
        </div>
      )
    }

    const spec = library.parts.get(node.part)
    if (!spec) return null
    const raises =
      !node.normalized.flattenedSurface &&
      (spec.isRaisedSurface ? spec.isRaisedSurface(node.props) : spec.role === 'surface')
    const nextInsideSurface = insideSurface || raises

    const helpers: GenerativeRenderHelpers<React.ReactNode> = {
      renderNode: (child) => drawNode(child, nextInsideSurface),
      renderNodes: (children) =>
        children?.map((child) => (
          <React.Fragment key={child.id}>{drawNode(child, nextInsideSurface)}</React.Fragment>
        )) ?? null,
      canTrigger: action.canTrigger,
      triggerAction: (req) => action.dispatch(node, req),
      insideSurface,
      streaming,
      animated,
    }

    return (
      <React.Fragment key={node.id}>
        {spec.render({
          id: node.id,
          props: node.props,
          normalized: node.normalized,
          helpers,
        })}
      </React.Fragment>
    )
  }

  if (!streaming && !code.trim()) return null

  return (
    <div
      role={inline ? 'group' : 'region'}
      aria-label={ariaLabel ?? words.generative.label}
      aria-busy={streaming || action.busy || undefined}
      data-slot="generative-surface"
      data-state={state}
      data-inline={inline || undefined}
      {...(!inline ? { 'data-primary-region': '' } : {})}
      className={cn('min-w-0', className)}
    >
      {tree.root && !invalid ? (
        drawNode(tree.root, false)
      ) : state === 'streaming' ? (
        <Loading label={words.generative.streaming}>
          <Column gap="sm">
            <Skeleton width="56%" height={16} />
            <Skeleton width="100%" line />
            <Skeleton width="76%" line />
          </Column>
        </Loading>
      ) : (
        <Column gap="sm">
          <Note
            tone="warning"
            announce={false}
            title={words.generative.invalid}
            actions={
              <Button
                variant="outline"
                size="sm"
                animated={animated}
                onClick={() => setShowFallbackSource((prev) => !prev)}
              >
                {showFallbackSource ? words.generative.hideSource : words.generative.showSource}
              </Button>
            }
          />
          {showFallbackSource ? (
            fallback ?? (
              <Card gap="xs">
                <Text as="div" mono pre>
                  {code}
                </Text>
              </Card>
            )
          ) : null}
        </Column>
      )}

      {action.failed ? <Note tone="error" title={words.generative.actionFailed} /> : null}
      {question ? (
        <ConfirmDialog
          open
          onOpenChange={(open) => { if (!open) action.close() }}
          title={question.title}
          description={question.description}
          confirmLabel={question.confirmLabel || words.generative.confirmAction}
          destructive={question.destructive ?? true}
          busy={action.busy}
          animated={animated}
          onConfirm={action.confirm}
        />
      ) : null}
    </div>
  )
}

export type GenerativePluginOptions = Pick<GenerativeSurfaceProps, 'library' | 'actions' | 'onAction' | 'onDiagnostics' | 'animated'> & {
  /** Override fence language names recognized in Markdown (defaults to `['sigrid-ui', 'sigrid']`). */
  readonly languages?: readonly string[] | undefined
  /** Override the fence state. An open fence in a stopped message falls back to readable source. */
  readonly streaming?: boolean | undefined
}

/**
 * Builds a `MarkdownPlugin` that draws ```sigrid-ui fenced blocks inside `Chat`, `MarkdownBlocks`, or `MarkdownDocument`
 * as live streaming `<GenerativeSurface inline>` trees.
 */
export function generativePlugin(options?: GenerativePluginOptions): MarkdownPlugin {
  return {
    languages: options?.languages ?? GENERATIVE_FENCE_LANGUAGES,
    // An unfinished message that has stopped is source text, never an executable panel.
    render: ({ code, source, open, streaming }) => {
      if (open && (streaming === false || options?.streaming === false)) return source
      return (
        <GenerativeSurface
          code={code}
          inline
          streaming={options?.streaming ?? open === true}
          library={options?.library}
          actions={options?.actions}
          onAction={options?.onAction}
          onDiagnostics={options?.onDiagnostics}
          fallback={source}
          animated={options?.animated}
        />
      )
    },
  }
}

/** Ready-to-use read-only `MarkdownPlugin` for ```sigrid-ui blocks using `SIGRID_GENERATIVE`. */
export const GENERATIVE_PLUGIN: MarkdownPlugin = /* @__PURE__ */ generativePlugin()
