// The address of a library's worker script, as a string: `import url from 'library/worker.js?worker&url'`. The app's
// bundler (Vite) builds the worker as a file of the app's own origin and gives its address; the package's build leaves
// the import to the app's bundler (scripts/build.mjs keeps it external). `GeoMap` hands MapLibre its worker this way.
// The pattern names MapLibre's folder: Vite's own types declare the bare `*?worker&url`, and two equal patterns would
// give the module two default exports where both are loaded (the showcase).
declare module 'maplibre-gl/dist/*?worker&url' {
  const url: string
  export default url
}
