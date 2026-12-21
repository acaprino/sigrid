// Compare shipped examples. Every preview renders a local React component in its own viewport.
import './canvas.css'
import * as React from 'react'
import { createRoot } from 'react-dom/client'
import { BASE_THEME, applyTheme } from '../src/index'
import { Comparison } from './canvas/board'
import * as tasks from './written/tasks'
import * as mail from './written/mail'
import * as notes from './written/notes'
import * as triage from './written/triage'
import * as desk from './written/document-desk'
import * as workspace from './written/workspace'

function example<S extends string>(id: string, name: string, { SCREENS, App }: {
  SCREENS: Record<S, string>
  App: React.ComponentType<{ initialScreen?: S }>
}) {
  const screens = (Object.keys(SCREENS) as S[]).map(key => ({ id: key, name: SCREENS[key] }))
  return { id, name, screens, render: (screen: string) => {
    const target = screens.find(s => s.id === screen)
    return target ? <App initialScreen={target.id} /> : null
  } }
}

const examples = [
  example('tasks', 'Tasks', tasks),
  example('document-desk', 'Document desk', desk),
  example('mail', 'Mail', mail),
  example('notes', 'Notes', notes),
  example('triage', 'Triage', triage),
  example('workspace', 'Workspace', workspace),
]

const scheme = window.matchMedia('(prefers-color-scheme: dark)')
const apply = () => applyTheme(document.documentElement, { theme: BASE_THEME, scheme: scheme.matches ? 'dark' : 'light' })
apply()
scheme.addEventListener('change', apply)

const params = new URLSearchParams(location.search)
const current = examples.find(item => item.id === params.get('example')) ?? examples[0]!
const screen = params.get('screen')
const root = createRoot(document.getElementById('root')!)
root.render(screen ? current.render(screen) ?? <p>Unknown example screen.</p> : <Comparison examples={examples} first={current} />)
