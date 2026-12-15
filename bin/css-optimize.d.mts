// Types of `@acaprino/sigrid/vite` (bin/css-optimize.mjs): the Vite plugin that leaves in an app only what it uses
// (the rules of its stylesheet, the default icon pack), and the function behind the first.

/** The passes of `optimizeCss`. */
export interface OptimizeCssOptions {
  /** Says whether a class or a `data-slot` value is in the app (see `usedIn`). Without it no rule is taken away. */
  used?: (name: string) => boolean
  /** Classes and slots to keep whatever `used` says, by name or by pattern: the ones an app puts on an element from data it loads. */
  keep?: readonly (string | RegExp)[]
  /** `false` keeps Tailwind's flat colours for browsers without `color-mix()`. */
  colorMix?: boolean
  /** `false` keeps the selectors as Tailwind wrote them. */
  selectors?: boolean
}

export interface OptimizeCssResult {
  css: string
  /** Whether `css` differs from what was given. */
  changed: boolean
  /** How many rules were taken away as unused. */
  dropped: number
}

/** The compiled stylesheet, smaller and quicker to match, drawing the same. */
export function optimizeCss(css: string, options?: OptimizeCssOptions): OptimizeCssResult

/**
 * A test for "is this name in the app": true when it is in one of the texts (the bundled JavaScript and HTML).
 * `seek` answers for many names in one reading of the texts.
 */
export function usedIn(...texts: string[]): ((name: string) => boolean) & { seek(names: Iterable<string>): void }

export interface SigridOptions extends Omit<OptimizeCssOptions, 'used'> {
  /** `false` keeps the rules of classes and parts the app does not use. */
  unused?: boolean
  /**
   * Whether Dreamdiver, the pack drawn where no `IconProvider` is mounted, goes in the bundle. By default it is left
   * out of an app whose own source (`src/`) mounts `<IconProvider pack={…}>`: an icon outside that provider then
   * throws. `true` keeps it (a provider around a part of the app only), `false` leaves it out whatever the source says.
   */
  defaultIcons?: boolean
}

/** The Vite plugin of an app built with Sigrid: `plugins: [react(), tailwind(), sigrid()]`. */
export function sigrid(options?: SigridOptions): {
  name: string
  enforce: 'post'
  config(config?: { root?: string }): { define?: Record<string, string> }
  generateBundle(this: unknown, options: unknown, bundle: Record<string, unknown>): void
}
