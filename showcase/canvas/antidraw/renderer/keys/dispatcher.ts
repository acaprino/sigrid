// Seam for Antidraw's keymap dispatcher. A key pressed in a frame while a canvas tool is on is replayed on the board
// (inspector/bridge) and marked here, so that the board gives it to its tools and never to its own shortcuts.
const fromFrames = new WeakSet<Event>()

export const markFromFrame = (event: Event) => { fromFrames.add(event) }
export const isFromFrame = (event: Event) => fromFrames.has(event)
