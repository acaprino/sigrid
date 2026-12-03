// Paints the held card in the page while native drag-and-drop carries its data.
const HELD_CARD_TILT = "4deg"

export function showBoardDragPreview(card: HTMLElement, data: DataTransfer, clientX: number, clientY: number): (() => void) | null {
  const doc = card.ownerDocument
  const view = doc.defaultView
  if (!view || typeof data.setDragImage !== "function") return null

  const bounds = card.getBoundingClientRect()
  const grabX = clientX - bounds.left
  const grabY = clientY - bounds.top
  const preview = card.cloneNode(true) as HTMLElement
  preview.removeAttribute("id")
  preview.removeAttribute("draggable")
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

  // A browser can fade its own drag image regardless of its CSS. Use a transparent image as the native cursor layer.
  const blank = doc.createElement("canvas")
  blank.width = blank.height = 1
  Object.assign(blank.style, { position: "fixed", left: "0", top: "0", pointerEvents: "none" })
  doc.body.append(blank)
  data.setDragImage(blank, 0, 0)
  const imageFrame = view.requestAnimationFrame(() => blank.remove())

  const position = (x: number, y: number) => {
    preview.style.translate = `${x - grabX}px ${y - grabY}px`
    preview.hidden = false
  }
  position(clientX, clientY)
  doc.body.append(preview)

  const controller = new AbortController()
  const options = { capture: true, signal: controller.signal }
  const finish = () => {
    controller.abort()
    view.cancelAnimationFrame(imageFrame)
    blank.remove()
    preview.remove()
  }
  const follow = (event: DragEvent) => position(event.clientX, event.clientY)
  doc.addEventListener("dragenter", follow, options)
  doc.addEventListener("dragover", follow, options)
  doc.addEventListener("dragleave", (event) => {
    if (event.relatedTarget === null && (
      event.target === doc.documentElement || event.clientX <= 0 || event.clientX >= view.innerWidth ||
      event.clientY <= 0 || event.clientY >= view.innerHeight
    )) preview.hidden = true
  }, options)
  doc.addEventListener("drop", finish, options)
  doc.addEventListener("dragend", finish, options)
  return finish
}
