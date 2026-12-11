// Deduplicated development-only warning helper shared across theme, palette and sound runtime boundaries.
declare const process: { env?: { NODE_ENV?: string } } | undefined

const warned = new Set<string>()

/** Logs a warning once per key outside production builds so silent fallbacks stay visible during development. */
export function warnDevOnce(key: string, message: string, detail?: unknown): void {
  try {
    if (process?.env?.NODE_ENV === 'production') return
  } catch {
    // Non-Node environments without `process` still warn in development.
  }
  if (warned.has(key)) return
  warned.add(key)
  if (detail !== undefined) console.warn(message, detail)
  else console.warn(message)
}
