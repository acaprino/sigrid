// The settings every app has: how it sounds, how it moves and the language the toolkit's parts speak, the person's
// choice, kept between visits. Light, dark and the system's look are not here: they are three commands of the palette,
// the same in every app.
import { useLayoutEffect, useState } from 'react'
import { WORDS_BY_LANGUAGE, type SigridLanguage } from '@acaprino/sigrid'
import { Cluster, Column, Icon, Section, ToggleGroup, ToggleGroupItem } from '@acaprino/sigrid/primitives'
import { ActionDisplayChoice, MotionChoice, SoundSettings, useKeptActionDisplay, useKeptMotion, useKeptSound } from '@acaprino/sigrid/assemblies'
import { ACTION_DISPLAY, LANGUAGE, MOTION, SOUND, THEME } from './look'

/** Each language the toolkit speaks, named in itself, so a person finds their own whatever the page speaks now. */
const LANGUAGES: Record<SigridLanguage, string> = { en: 'English', it: 'Italiano' }

const isLanguage = (value: string | null): value is SigridLanguage => value !== null && Object.hasOwn(WORDS_BY_LANGUAGE, value)

/**
 * The language the person chose, kept under `LANGUAGE`, and the page's `lang` with it, so screen readers and the
 * browser read the page in that language. The root passes it to `WordsProvider`.
 */
export function useKeptLanguage(): [language: SigridLanguage, change: (next: SigridLanguage) => void] {
  const [language, setLanguage] = useState<SigridLanguage>(() => {
    try {
      const kept = window.localStorage.getItem(LANGUAGE)
      return isLanguage(kept) ? kept : 'en'
    } catch {
      return 'en'
    }
  })
  useLayoutEffect(() => {
    // Only when it differs: an attribute written again on the root has the browser restyle the whole page.
    if (document.documentElement.lang !== language) document.documentElement.lang = language
  }, [language])
  const change = (next: SigridLanguage) => {
    setLanguage(next)
    try {
      window.localStorage.setItem(LANGUAGE, next)
    } catch {
      // Storage refused (a private window): the choice holds for this visit.
    }
  }
  return [language, change]
}

export function Settings({ language, onLanguage }: { language: SigridLanguage; onLanguage: (next: SigridLanguage) => void }) {
  // The same keys the root reads: a change here is heard and seen at once.
  const [sound, changeSound] = useKeptSound(SOUND)
  const [motion, changeMotion] = useKeptMotion(MOTION)
  const [actionDisplay, changeActionDisplay] = useKeptActionDisplay(ACTION_DISPLAY)
  // The words of these choices are the toolkit's, in the language chosen below: the app passes none.
  return (
    <Column gap="lg" pad="lg" width="prose">
      <Section title="Action buttons" icon={<Icon name="changeIcon" />}>
        <ActionDisplayChoice value={actionDisplay} onChange={changeActionDisplay} />
      </Section>
      <Section title="Sound" icon={<Icon name="notifications" />}>
        <SoundSettings value={sound} pack={THEME.soundPack ?? undefined} onChange={changeSound} />
      </Section>
      <Section title="Motion" icon={<Icon name="play" />}>
        <MotionChoice value={motion} onChange={changeMotion} />
      </Section>
      {/* No icon: the toolkit has none that means a language, and the empty slot keeps the headings in line. */}
      <Section title="Language">
        <Cluster>
          <ToggleGroup aria-label="Language" value={language} onValueChange={(next) => isLanguage(next) && onLanguage(next)}>
            {Object.entries(LANGUAGES).map(([id, name]) => (
              <ToggleGroupItem key={id} value={id}>{name}</ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Cluster>
      </Section>
    </Column>
  )
}
