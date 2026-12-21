// Sigrid Canvas: compare screens of the showcase's examples, apps and UX flows. With `screen` in the address the page
// is one frame's preview and loads only that source; without it, the board.
import './canvas.css'
import { createRoot } from 'react-dom/client'

const params = new URLSearchParams(location.search)
const root = createRoot(document.getElementById('root')!)
if (params.has('screen')) {
  void import('./canvas/preview').then(({ mountPreview }) => mountPreview(root, params))
} else {
  void import('./canvas/board').then(({ mountBoard }) => mountBoard(root, params))
}
