import type { Plugin } from 'vite'

export declare function tagSource(options: { root: string }): Plugin & {
  transform: { handler: (code: string, id: string) => { code: string; map: null } | null }
}
