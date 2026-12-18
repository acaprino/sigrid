// The card a person holds: a copy of it under the pointer, and what the rest of the page hears of it.
const HELD_CARD_TILT = "4deg"

export type HeldCard = {
  /** Puts the copy under the pointer, by the point the card was taken at. Written to the element: React draws nothing. */
  move: (clientX: number, clientY: number) => void
  remove: () => void
}

/** Paints a copy of the card in the page, tilted, taken by the point under the pointer. */
export function holdBoardCard(card: HTMLElement, clientX: number, clientY: number): HeldCard | null {
  const doc = card.ownerDocument
  const view = doc.defaultView
  if (!view) return null

  const bounds = card.getBoundingClientRect()
  const grabX = clientX - bounds.left
  const grabY = clientY - bounds.top
  const preview = card.cloneNode(true) as HTMLElement
  preview.removeAttribute("id")
  preview.removeAttribute("data-item-key")
  preview.removeAttribute("data-insert")
  preview.removeAttribute("data-held")
  preview.setAttribute("data-slot", "board-drag-preview")
  preview.setAttribute("aria-hidden", "true")
  preview.inert = true
  for (const element of preview.querySelectorAll("[id]")) element.removeAttribute("id")

  // The card can come from a nested theme. Copy its tokens before moving the copy outside the scroller.
  const style = view.getComputedStyle(card)
  for (const name of style) {
    if (name.startsWith("--")) preview.style.setProperty(name, style.getPropertyValue(name))
  }
  Object.assign(preview.style, {
    position: "fixed", left: "0", top: "0", zIndex: "60", pointerEvents: "none",
    boxSizing: "border-box", width: `${bounds.width}px`, opacity: "1",
    backgroundColor: style.backgroundColor, color: style.color, font: style.font,
    direction: style.direction, colorScheme: style.colorScheme,
    transition: "none", rotate: HELD_CARD_TILT, transformOrigin: `${grabX}px ${grabY}px`,
    boxShadow: "var(--elevation-float)",
  })

  const move = (x: number, y: number) => {
    preview.style.translate = `${x - grabX}px ${y - grabY}px`
  }
  move(clientX, clientY)
  doc.body.append(preview)
  return { move, remove: () => preview.remove() }
}

export type CarriedCard = {
  /** The pointer is over `element`, a place outside the board (null: over none). Says whether the place takes the card. */
  over: (element: Element | null, clientX: number, clientY: number) => boolean
  /** The card is let go (`put`) or put back. Let go on a place that takes it, the place gets it: says whether it did. */
  end: (clientX: number, clientY: number, put: boolean) => boolean
}

/**
 * What a held card tells the rest of the page: the events of the browser's own drag, with the card's data by type.
 * `dragstart` and `dragend` come from the card, and a place outside the board (a row of the sidebar) hears
 * `dragenter`, `dragover`, `dragleave` and `drop`: a place written for a row dragged by the browser takes a card with
 * the same handlers, and takes it by cancelling `dragover`, as it does for the browser. Null where the browser cannot
 * make the events (no `DataTransfer` to build): the card then stays on the board.
 */
// shortcut: the events are made here, so a card cannot leave the window and the pointer shows no drop cursor; give
// the places a pointer drag of their own when the lists move to it too.
export function carryBoardCard(card: HTMLElement, data: Readonly<Record<string, string>>, clientX: number, clientY: number): CarriedCard | null {
  const doc = card.ownerDocument
  const view = doc.defaultView
  if (!view || typeof view.DataTransfer !== "function" || typeof view.DragEvent !== "function") return null
  let transfer: DataTransfer
  try {
    transfer = new view.DataTransfer()
    for (const [type, value] of Object.entries(data)) transfer.setData(type, value)
  } catch {
    return null
  }
  let place: Element | null = null
  let taken = false
  /** Says whether a listener cancelled the event. */
  const tell = (type: string, to: EventTarget, x: number, y: number, related: Element | null = null) =>
    !to.dispatchEvent(new view.DragEvent(type, { bubbles: true, cancelable: true, composed: true, clientX: x, clientY: y, dataTransfer: transfer, relatedTarget: related }))
  tell("dragstart", card, clientX, clientY)
  return {
    over: (element, x, y) => {
      if (element !== place) {
        const left = place
        place = element
        // In the browser's order: the place entered hears it before the place left.
        if (element) tell("dragenter", element, x, y, left)
        if (left?.isConnected) tell("dragleave", left, x, y, element)
      }
      taken = element ? tell("dragover", element, x, y) : false
      return taken
    },
    end: (x, y, put) => {
      const to = place
      const accepted = put && taken && to?.isConnected === true
      place = null
      taken = false
      if (to?.isConnected) tell(accepted ? "drop" : "dragleave", to, x, y)
      tell("dragend", card.isConnected ? card : doc, x, y)
      return accepted
    },
  }
}
