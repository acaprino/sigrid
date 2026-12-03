// Shared repository paths and React waits for the focused regression tests.
import { readdirSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { act } from '@testing-library/react'

/**
 * The repository's folder, with its trailing slash (`${root}src/…` and `join(root, 'src')` both work). From the path of
 * this file, not `new URL('../', import.meta.url)`: under jsdom `URL` is jsdom's, which `fileURLToPath` refuses.
 */
export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '/')

/** Every file under `dir`, in its subfolders too. */
export function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name)
    return statSync(full).isDirectory() ? walk(full) : [full]
  })
}

/**
 * Lets React finish what is pending: the microtasks, and with `ms` also a timer of that many milliseconds (what an
 * overlay, a debounce or a lazy import needs to arrive). Each test file keeps the wait it was written with.
 */
export const settle = (ms?: number) =>
  act(async () => {
    if (ms !== undefined) await new Promise((done) => setTimeout(done, ms))
  })

/** `settle(30)`: the wait for a menu, a palette or a command to arrive. */
export const flush = () => settle(30)
