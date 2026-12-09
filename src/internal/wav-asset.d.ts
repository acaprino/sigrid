// Recorded interaction WAV files imported by optional `@acaprino/sigrid/sounds-*` subpath entries.
// esbuild (scripts/build.mjs) bundles them as `data:audio/wav;base64,…` data URLs, and Vite resolves them natively.
declare module '*.wav' {
  const src: string
  export default src
}
