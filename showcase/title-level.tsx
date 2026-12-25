// The level of an example app's page title: 1 where the app is the whole page (the theme bench), 2 where it is a
// sample under the title of a showcase page.
import * as React from 'react'

export const TitleLevel = React.createContext<1 | 2>(2)
export const useTitleLevel = () => React.useContext(TitleLevel)

/** Names, for a screen reader, a place that draws no title of its own. */
export function PlaceTitle({ children }: { children: React.ReactNode }) {
  const Title = useTitleLevel() === 1 ? 'h1' : 'h2'
  return <Title className="sr-only">{children}</Title>
}
