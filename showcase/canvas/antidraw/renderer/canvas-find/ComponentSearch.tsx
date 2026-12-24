/**
 * Find a frame: the card. CanvasFind puts it on the canvas.
 *
 * WHERE IT GOES
 *   Floats over the canvas, top right, 12px in from the canvas's edges. The
 *   canvas is not dimmed.
 *
 * BEHAVIOUR
 *   Ctrl+F         opens it with the field focused and its text selected
 *                  (reopening keeps the last query, like browser find).
 *   typing         lists the matches, the first highlighted.
 *   ↓ / ↑          moves the highlight (wraps); the canvas stays put.
 *   ↵              goes to the highlighted match.
 *   click a row    goes to that match.
 *   Esc / Close    closes; the camera stays where it is.
 *   With no query only the field shows. The focus stays in the field while
 *   the matches are gone through. Tab moves it on, as anywhere.
 *
 * MATCHING
 *   Case-insensitive, spaces ignored (in the query and the name). The name
 *   first; then every word of the query in the name or the second text (theme,
 *   scheme, size); then the letters of the name in order ("chf" →
 *   CheckoutForm). Names rank by where the match starts.
 *
 * Sigrid: the parts, colours and sizes are the toolkit's. A board shows one
 * screen in many frames, so a match is a frame's id, and its second text tells
 * it from the others.
 */
import { useEffect, useId, useMemo, useRef, useState } from "react"
import { Button } from "@acaprino/sigrid/primitives"
import { SearchField } from "@acaprino/sigrid/components"
import { cn } from "@/renderer/lib/utils"

/** A frame to find: its id, its name, and the second text that tells it from another of that name. */
export type FindableFrame = { name: string; label?: string; detail?: string }

/* ── Matching ─────────────────────────────────────────────────────────── */

type Hit = { frame: string; label: string; detail: string; idx: number[]; detailIdx: number[]; rank: number }

// A letter lowercased, kept to one code point so the indices stay the name's:
// "İ" lowercases to "i" and a combining dot, and is matched as "i".
// Sigrid: a size is written 390 × 844 and typed 390x844.
const lower = (ch: string) => (ch === "×" ? "x" : [...ch.toLowerCase()][0]!)

// Indices are into [...name] (code points, as Name draws it), spaces skipped
// on both sides, so "hero section" is a substring of "Hero Section".
function match(q: string, name: string): { idx: number[]; substring: boolean } | null {
  const s = [...q].filter((ch) => !/\s/.test(ch)).map(lower)
  if (!s.length) return { idx: [], substring: true }
  const at: number[] = []
  const n: string[] = []
  ;[...name].forEach((ch, i) => {
    if (/\s/.test(ch)) return
    at.push(i)
    n.push(lower(ch))
  })
  for (let start = 0; start + s.length <= n.length; start++) {
    if (s.every((ch, k) => n[start + k] === ch)) return { idx: s.map((_, k) => at[start + k]!), substring: true }
  }
  const idx: number[] = []
  for (let i = 0, j = 0; i < n.length && j < s.length; i++) if (n[i] === s[j]) idx.push(at[i]!), j++
  return idx.length === s.length ? { idx, substring: false } : null
}

function find(q: string, label: string, detail: string): Pick<Hit, "idx" | "detailIdx" | "rank"> | null {
  const name = match(q, label)
  if (name?.substring) return { idx: name.idx, detailIdx: [], rank: 0 }
  const within = (word: string, text: string) => {
    const m = match(word, text)
    return m?.substring ? m.idx : null
  }
  // A size typed whole (390 × 844) is one piece of the second text.
  const whole = within(q, detail)
  if (whole) return { idx: [], detailIdx: whole, rank: 1 }
  const words = q.trim().split(/\s+/).map((word) => ({ idx: within(word, label), detailIdx: within(word, detail) }))
  if (words.every((w) => w.idx || w.detailIdx)) {
    return { idx: words.flatMap((w) => w.idx ?? []), detailIdx: words.flatMap((w) => (w.idx ? [] : w.detailIdx!)), rank: 1 }
  }
  return name && { idx: name.idx, detailIdx: [], rank: 2 }
}

function search(q: string, frames: FindableFrame[]): Hit[] {
  if (!q.trim()) return []
  // Two frames alike in every word are told apart by their place on the board.
  const seen = new Map<string, number>()
  const alike = (f: FindableFrame) => JSON.stringify([f.label ?? f.name, f.detail])
  for (const f of frames) seen.set(alike(f), (seen.get(alike(f)) ?? 0) + 1)
  const hits = frames.flatMap((f, i) => {
    const label = f.label ?? f.name
    const detail = [f.detail, seen.get(alike(f))! > 1 ? `#${i + 1}` : ""].filter(Boolean).join(" · ")
    const m = find(q, label, detail)
    return m ? [{ frame: f.name, label, detail, ...m }] : []
  })
  return hits.sort((a, b) => a.rank - b.rank || (a.idx[0] ?? 0) - (b.idx[0] ?? 0))
}

function Name({ text, idx }: { text: string; idx: number[] }) {
  const set = new Set(idx)
  const runs: { s: string; on: boolean }[] = []
  ;[...text].forEach((ch, i) => {
    const on = set.has(i)
    const last = runs[runs.length - 1]
    if (last && last.on === on) last.s += ch
    else runs.push({ s: ch, on })
  })
  return (
    <>
      {runs.map((r, i) =>
        r.on ? (
          <mark key={i} className="bg-transparent font-medium text-ink underline underline-offset-2">
            {r.s}
          </mark>
        ) : (
          <span key={i}>{r.s}</span>
        ),
      )}
    </>
  )
}

/* ── The card ─────────────────────────────────────────────────────────── */

export function ComponentSearch({
  components,
  initialQuery = "",
  onGoTo,
  onClose,
}: {
  /** The frames on the canvas. */
  components: FindableFrame[]
  initialQuery?: string
  /** Go to this frame: select it and bring it into view. */
  onGoTo?: (name: string) => void
  onClose?: () => void
}) {
  const id = useId()
  const [q, setQ] = useState(initialQuery)
  // The highlighted match, by frame: ↓ / ↑ move it, ↵ goes to it. By frame so
  // it stays on the same one while the list changes under it (a frame added
  // or deleted); the first match when it's gone, or after typing.
  const [curName, setCurName] = useState<string | null>(null)
  const hits = useMemo(() => search(q, components), [q, components])
  const cur = Math.max(0, hits.findIndex((h) => h.frame === curName))
  const input = useRef<HTMLInputElement>(null)
  const list = useRef<HTMLDivElement>(null)

  const move = (i: number) => {
    if (hits.length) setCurName(hits[(i + hits.length) % hits.length]!.frame)
  }
  const go = (i: number) => {
    const hit = hits[i]
    if (!hit) return
    setCurName(hit.frame)
    onGoTo?.(hit.frame)
  }
  const focusField = () => {
    input.current?.focus()
    input.current?.select()
  }

  useEffect(focusField, [])

  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${cur}"]`)?.scrollIntoView({ block: "nearest" })
  }, [cur, hits])

  const onKey = (e: React.KeyboardEvent) => {
    // An IME's keys (Enter commits the composition, arrows pick a candidate).
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      move(cur + (e.key === "ArrowDown" ? 1 : -1))
    } else if (e.key === "Enter") {
      e.preventDefault()
      go(cur)
    }
  }
  // Wherever the focus is in the card.
  const onCardKey = (e: React.KeyboardEvent) => {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (e.key === "Escape" && !e.defaultPrevented) {
      // Not when a popover already took it (it closes first).
      e.preventDefault()
      onClose?.()
    } else if (e.key.toLowerCase() === "f" && (e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault()
      focusField()
    }
  }

  return (
    <div
      role="search"
      aria-label="Find a frame"
      className="w-72 max-w-full overflow-hidden rounded-lg border border-line bg-raised text-ink shadow-float"
      onKeyDown={onCardKey}
    >
      <div className="flex items-center gap-1 p-2">
        <SearchField
          ref={input}
          variant="inset"
          className="min-w-0 flex-1"
          value={q}
          onValueChange={(next) => {
            setQ(next)
            setCurName(null)
          }}
          onKeyDown={onKey}
          placeholder="Name, theme or size"
          aria-label="Find a frame"
          aria-controls={hits.length > 0 ? `${id}-list` : undefined}
          aria-activedescendant={hits.length > 0 ? `${id}-${cur}` : undefined}
          autoComplete="off"
          spellCheck={false}
        />
        <Button variant="ghost" size="sm" onClick={onClose}>
          Close
        </Button>
      </div>

      <p role="status" className={cn("px-3 pb-3 text-sm text-ink-soft", (hits.length > 0 || !q.trim()) && "sr-only")}>
        {!q.trim() ? "" : hits.length === 0 ? "No frame matches." : hits.length === 1 ? "1 frame" : `${hits.length} frames`}
      </p>
      {hits.length > 0 && (
        <div
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label="Frames found"
          className="max-h-60 overflow-y-auto border-t border-line p-1"
          // A press on a row leaves the focus in the field: ↓, ↑ and ↵ go on from it.
          onMouseDown={(e) => e.preventDefault()}
        >
          {hits.map((h, i) => (
            <div
              key={h.frame}
              id={`${id}-${i}`}
              data-i={i}
              role="option"
              aria-selected={i === cur}
              onClick={() => go(i)}
              className={cn(
                "flex min-h-(--row-height) cursor-default flex-col justify-center rounded-md px-2 py-1 text-sm text-ink-soft",
                i === cur ? "bg-selected" : "hover:bg-ink/4",
              )}
            >
              <span data-find-name="" className="truncate text-ink">
                <Name text={h.label} idx={h.idx} />
              </span>
              {h.detail && (
                <span data-find-detail="" className="truncate text-xs">
                  <Name text={h.detail} idx={h.detailIdx} />
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
