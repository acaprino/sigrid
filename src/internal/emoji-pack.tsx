// Root emoji pack context: an app can choose one offline artwork pack at its root (`EmojiProvider`) — Microsoft Fluent
// Emoji (Flat, Color, High Contrast, 3D), Google Noto Emoji, or Blobmoji — or override per picker. Without an
// `EmojiProvider` (or with `pack={undefined}`), Sigrid renders native system Unicode emoji glyphs with zero extra bytes.
import { createContext, useContext, type ReactNode } from 'react'

/** Identifiers of the built-in system renderer and Sigrid's six optional offline emoji artwork packs. */
export const EMOJI_PACK_IDS = [
  'native',
  'fluent-flat',
  'fluent-color',
  'fluent-hc',
  'fluent-3d',
  'noto',
  'blobmoji',
] as const

export type EmojiPackId = (typeof EMOJI_PACK_IDS)[number]

/** True for a known `EmojiPackId`. */
export function isEmojiPackId(value: unknown): value is EmojiPackId {
  return typeof value === 'string' && (EMOJI_PACK_IDS as readonly string[]).includes(value)
}

/** Rendering format of an `EmojiPack`. */
export type EmojiPackFormat = 'svg' | 'svg-monochrome' | 'webp'

/**
 * An offline or pluggable emoji artwork pack for `EmojiProvider` and `EmojiPicker`.
 * Maps normalized lowercase hyphenated Unicode hexcodes (e.g. `'1f600'`, `'1f44d-1f3fd'`, `'2764'`) to data URIs or
 * asset URLs. Packs with `format: 'svg-monochrome'` render as alpha masks inheriting `currentColor` so they adapt
 * automatically to light/dark themes and project tint colours.
 */
export interface EmojiPack {
  /** Stable identifier of the pack (e.g. `'fluent-flat'`, `'fluent-color'`, `'fluent-hc'`, `'fluent-3d'`, `'noto'`, `'blobmoji'`). */
  readonly id: string
  /** Human-readable name (e.g. `'Fluent Flat'`, `'Fluent High Contrast'`, `'Noto Emoji'`, `'Blobmoji'`). */
  readonly label: string
  /** Asset rendering strategy: color SVG, monochrome tintable SVG mask, or 64px WebP raster. */
  readonly format: EmojiPackFormat
  /** When `true`, glyphs inherit `currentColor` and accept an explicit colour tint (enabled on Fluent High Contrast). */
  readonly tintable?: boolean | undefined
  /** Offline map from normalized lowercase hexcode to compact SVG/WebP data URI (or base64 payload expanded via `prefix`). */
  readonly assets: Readonly<Record<string, string>>
  /** Optional prefix prepended to raw values in `assets` (e.g. `'data:image/webp;base64,'`). */
  readonly assetPrefix?: string | undefined
  /** Optional dynamic resolver for hexcodes outside the bundled map (e.g. a self-hosted full Unicode directory). */
  readonly resolve?: ((hexcode: string) => string | undefined) | undefined
}

/** Converts a Unicode emoji glyph string into its normalized lowercase hyphenated hexcode (e.g. `'1f44d-1f3fd'`). */
export function emojiToHexcode(emoji: string, stripFe0f = false): string {
  const parts: string[] = []
  for (const ch of emoji) {
    const cp = ch.codePointAt(0)
    if (cp === undefined) continue
    if (stripFe0f && cp === 0xfe0f) continue
    parts.push(cp.toString(16).toLowerCase())
  }
  return parts.join('-')
}

const SAFE_PACK_ASSET_URL = /^(?:https?:\/\/|\/(?!\/)|data:image\/(?:png|jpeg|jpg|webp|gif|avif|svg\+xml)[;,])/i

function expandAsset(pack: EmojiPack, raw: string | undefined): string | undefined {
  if (!raw) return undefined
  const url =
    !pack.assetPrefix || raw.startsWith('data:') || raw.startsWith('http://') || raw.startsWith('https://') || raw.startsWith('/')
      ? raw
      : `${pack.assetPrefix}${raw}`
  return SAFE_PACK_ASSET_URL.test(url) ? url : undefined
}

function ownAsset(pack: EmojiPack, key: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(pack.assets, key) ? expandAsset(pack, pack.assets[key]) : undefined
}

const FITZPATRICK_HEX = /-1f3f[b-f](?=-|$)/g
const EXPLICIT_HEXCODE = /^[0-9a-fA-F]{4,6}(?:-[0-9a-fA-F]{2,6})*$/

/**
 * Resolves the asset URL / data URI for a Unicode emoji (or explicit hexcode) from an `EmojiPack`.
 * Tries exact hexcode, FE0F-stripped hexcode, skin-tone-stripped base hexcode (so monochrome or partial packs such as
 * Fluent High Contrast keep rendering their own style for toned picks), and optional `pack.resolve`.
 * Rejects unsafe URL schemes and returns `undefined` when absent so the caller falls back cleanly to native glyphs.
 */
export function resolveEmojiAsset(pack: EmojiPack | null | undefined, emojiOrHex: string): string | undefined {
  if (!pack || !emojiOrHex) return undefined
  const isExplicitHex = EXPLICIT_HEXCODE.test(emojiOrHex) && /[0-9]/.test(emojiOrHex)
  const exact = isExplicitHex ? emojiOrHex.toLowerCase() : emojiToHexcode(emojiOrHex, false)
  const stripped = isExplicitHex ? exact.replace(/-fe0f(?=-|$)/g, '') : emojiToHexcode(emojiOrHex, true)
  const baseTone = stripped.replace(FITZPATRICK_HEX, '')

  const hit =
    ownAsset(pack, exact) ??
    (stripped !== exact ? ownAsset(pack, stripped) : undefined) ??
    (baseTone !== stripped ? ownAsset(pack, baseTone) : undefined)
  if (hit) return hit

  if (pack.resolve) {
    return (
      expandAsset(pack, pack.resolve(exact)) ??
      (stripped !== exact ? expandAsset(pack, pack.resolve(stripped)) : undefined) ??
      (baseTone !== stripped ? expandAsset(pack, pack.resolve(baseTone)) : undefined)
    )
  }
  return undefined
}

const EmojiPackContext = createContext<EmojiPack | null>(null)

export interface EmojiProviderProps {
  /** The emoji artwork pack drawn by `EmojiPicker` and `EmojiPickerValue` in this subtree. Absent: system native emojis. */
  pack?: EmojiPack | undefined
  children: ReactNode
}

/**
 * Sets the emoji artwork pack for an app at its root (`undefined` for native system emojis, or an optional offline pack
 * such as `FLUENT_FLAT_EMOJIS` from `@acaprino/sigrid/emojis-fluent-flat`).
 */
export function EmojiProvider({ pack, children }: EmojiProviderProps) {
  return <EmojiPackContext.Provider value={pack ?? null}>{children}</EmojiPackContext.Provider>
}

/** Returns the active `EmojiPack` from `EmojiProvider`, or `null` when rendering native system emojis. */
export function useEmojiPack(): EmojiPack | null {
  return useContext(EmojiPackContext)
}
