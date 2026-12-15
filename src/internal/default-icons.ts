// The pack that draws an icon where no `IconProvider` is mounted: Dreamdiver. An app that gives every icon a pack of
// its own at the root says so in its build (`sigrid({ defaultIcons: false })` from `@acaprino/sigrid/vite` defines
// the name below as false), and its bundler then leaves Dreamdiver out of the app. An icon drawn outside every
// `IconProvider` is then an error, said at once.
import { DREAMDIVER_ICONS } from './DreamdiverIcons'
import type { IconPack } from './icon-pack'

declare const __SIGRID_DEFAULT_ICONS__: boolean | undefined

/** Null only in an app built without the default pack. */
export const DEFAULT_ICONS: IconPack | null = typeof __SIGRID_DEFAULT_ICONS__ === 'boolean' && !__SIGRID_DEFAULT_ICONS__ ? null : DREAMDIVER_ICONS

/** The pack to draw with: the one of the enclosing `IconProvider`, else the default. */
export function packOr(active: IconPack | null): IconPack {
  const pack = active ?? DEFAULT_ICONS
  if (pack === null) throw new Error('[sigrid] This app is built without the default icons (`defaultIcons: false`): mount <IconProvider pack={…}> at its root, around every part.')
  return pack
}
