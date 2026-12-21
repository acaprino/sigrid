// One screen of a written example, alone in a Canvas frame, in the frame's theme and scheme.
import * as React from 'react'
import { BASE_THEME, applyTheme, applyThemePreset, isThemePresetId, themePresetById } from '../../src/index'
import { PreviewIcons } from '../preview-icons'
import type { PreviewProps } from './sources'

export function ExamplePreview({ screen, theme, scheme, App }: PreviewProps & { App: React.ComponentType<{ initialScreen?: never }> }) {
  const preset = isThemePresetId(theme) ? theme : null
  React.useLayoutEffect(() => {
    const root = document.documentElement
    if (preset) {
      applyThemePreset(root, preset, { scheme })
    } else {
      applyThemePreset(root, null)
      applyTheme(root, { theme: BASE_THEME, scheme })
    }
  }, [preset, scheme])
  const app = <App initialScreen={screen as never} />
  return preset ? <PreviewIcons id={themePresetById(preset).iconPack}>{app}</PreviewIcons> : app
}
