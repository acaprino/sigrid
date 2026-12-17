// Runs before the page's own scripts, on Android: asks the plugin for the insets, which also makes it write
// `--safe-top|right|bottom|left` on this document. A refusal is the missing permission `sigrid:default`.
;(function () {
  var internals = window.__TAURI_INTERNALS__
  if (!internals || typeof internals.invoke !== 'function') return
  internals.invoke('plugin:sigrid|get_insets').catch(function (error) {
    console.warn('tauri-plugin-sigrid: the insets were not read (' + error + '). Is `sigrid:default` in the capability?')
  })
})()
