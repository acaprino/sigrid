// Farther: trips to quiet places, and the screens every app of a phone needs, one after the other. The first screen
// A whole app in the toolkit's frame, written by hand (showcase/written/farther.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
// asks for one thing (`CoverLayout`): a picture as its ground, one sentence over it and, at the foot, the ways to go
// on. Then the address and a password (`AuthForm`), one question about the person, the permission to send alerts
// asked with its reason, the home with one trip as its protagonist, a list that is empty until something is saved,
// the profile and its settings, and the plan that costs, offered from the profile and never in the way.
// On a phone each screen begins with its own name (`PageHead`) and the views are tabs at the foot; in a window the app
// keeps its title bar and its sidebar.
import { useState, type ReactNode } from 'react'
import { Badge, Button, Card, Cluster, Column, Heading, Icon, Page, Picture, Section, Switch, Text, type IconName } from '@acaprino/sigrid/primitives'
import { DescriptionList, Empty, Steps, ItemList, ItemRow, SettingRow, Toasts, type ToastItem } from '@acaprino/sigrid/components'
import { AppShell, BottomTab, BottomTabs, CoverLayout, Inspector, NavItem, PageHead, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, ToolbarSpacer, useAppShell } from '@acaprino/sigrid/layout'
import { AuthForm, ChoiceCard, ChoiceCards, ChoiceGroup, type AuthMode } from '@acaprino/sigrid/assemblies'

const APP_NAME = 'Farther'
const VIEWS = [
  { id: 'explore', label: 'Explore', icon: 'globe' },
  { id: 'saved', label: 'Saved', icon: 'favorite' },
  { id: 'profile', label: 'Profile', icon: 'account' },
] as const satisfies readonly { id: string; label: string; icon: IconName }[]
type ViewId = typeof VIEWS[number]['id']
type Stage = 'welcome' | 'account' | 'style' | 'alerts' | 'app' | 'plus'

// The pictures, drawn here so the example needs no file: an app gives the address of its photographs.
// design-check-ignore-next-line color-value: the colours of the sample pictures, which are content
const SEA = ['#0f5f78', '#1f8fa6', '#43bccb', '#e9d6ad', '#f6ead0'] as const
// The first screen: the sea seen from above, the surf and a beach where the panel begins, a boat on the water.
const COVER = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 640" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SEA[0]}"/><stop offset=".4" stop-color="${SEA[1]}"/><stop offset=".62" stop-color="${SEA[2]}"/></linearGradient></defs><rect width="390" height="640" fill="url(#s)"/><path d="M0 392Q70 372 150 388T300 380T390 384V640H0Z" fill="${SEA[4]}" opacity=".75"/><path d="M0 408Q80 392 160 404T320 398T390 402V640H0Z" fill="${SEA[3]}"/><g fill="none" stroke="${SEA[4]}" stroke-linecap="round" opacity=".55"><path d="M20 360Q90 344 170 358T380 352" stroke-width="3"/><path d="M60 330Q140 318 220 330" stroke-width="2"/></g><path d="M300 300Q284 230 290 150" fill="none" stroke="${SEA[4]}" stroke-width="12" stroke-linecap="round" opacity=".35"/><path d="M290 70Q312 100 312 140V250Q312 262 300 262H280Q268 262 268 250V140Q268 100 290 70Z" fill="${SEA[4]}"/><rect x="278" y="150" width="24" height="64" rx="5" fill="${SEA[0]}"/><rect x="282" y="226" width="16" height="22" rx="3" fill="${SEA[2]}"/></svg>`,
)}`
// A place: a sky, the sea or a lake, the land in two colours.
type Scene = { sky: string; water: string; land: readonly [string, string] }
const drawn = ({ sky, water, land }: Scene) => `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><rect width="400" height="300" fill="${sky}"/><path d="M0 170 80 96 150 140 240 60 330 132 400 100V300H0Z" fill="${land[0]}"/><path d="M0 200 120 168 260 196 400 172V300H0Z" fill="${land[1]}"/><rect y="226" width="400" height="74" fill="${water}"/></svg>`,
)}`

// design-check-ignore-next-line color-value: the colours of the sample pictures, which are content
const SCENES: Readonly<Record<string, Scene>> = { lofoten: { sky: '#c9dbe8', water: '#2f6f8f', land: ['#7d8e9e', '#3f5d4b'] }, faroe: { sky: '#d8dfe4', water: '#3c6e7e', land: ['#8a9a7b', '#55704a'] }, azores: { sky: '#cfe4ec', water: '#2b7d93', land: ['#7fae7a', '#3f7a46'] }, hebrides: { sky: '#e3e6ea', water: '#3f9aa6', land: ['#a7a58f', '#6f7d5c'] } }
const PLACES = [
  { id: 'lofoten', name: 'Lofoten Islands', country: 'Norway', line: 'Fishing villages under steep peaks, light until midnight in June', nights: 7, from: 640 },
  { id: 'faroe', name: 'Faroe Islands', country: 'Denmark', line: 'Eighteen islands, more sheep than people, roads that end at the sea', nights: 5, from: 720 },
  { id: 'azores', name: 'Flores, Azores', country: 'Portugal', line: 'Waterfalls on every slope and hydrangeas along the roads', nights: 6, from: 540 },
  { id: 'hebrides', name: 'Outer Hebrides', country: 'Scotland', line: 'White beaches and green water, and nobody on them', nights: 4, from: 480 },
] as const
type Place = typeof PLACES[number]
const picture = (place: Place) => drawn(SCENES[place.id] ?? SCENES.lofoten!)

const STYLES = [
  { id: 'slow', name: 'Slowly', note: 'One place, many days' },
  { id: 'far', name: 'Off the map', note: 'Islands, trails, few people' },
  { id: 'cities', name: 'Small towns', note: 'Walk everywhere, eat late' },
  { id: 'family', name: 'With children', note: 'Short trips, easy days' },
] as const
type StyleId = typeof STYLES[number]['id']

const PLANS = [
  { id: 'year', name: 'Yearly', note: '€39.99 a year · 2 months free' },
  { id: 'month', name: 'Monthly', note: '€3.99 a month' },
] as const
type PlanId = typeof PLANS[number]['id']

export function App() {
  const [stage, setStage] = useState<Stage>('welcome')
  const [mode, setMode] = useState<AuthMode>('signUp')
  const [name, setName] = useState('Sam')
  const [style, setStyle] = useState<StyleId>('far')
  const [alerts, setAlerts] = useState(false)
  const [plan, setPlan] = useState<PlanId>('year')
  const [plus, setPlus] = useState(false)
  const [view, setView] = useState<ViewId>('explore')
  const [saved, setSaved] = useState<readonly Place['id'][]>([])
  const [notices, setNotices] = useState<ToastItem[]>([])
  // The place a row opened, and whether its page is shown: the page keeps its place while it closes.
  const [opened, setOpened] = useState<Place>(PLACES[1])
  const [detail, setDetail] = useState(false)

  const open = (place: Place) => { setOpened(place); setDetail(true) }
  const kept = saved.includes(opened.id)
  function keep(place: Place) {
    if (saved.includes(place.id)) {
      setSaved((ids) => ids.filter((id) => id !== place.id))
      return
    }
    setSaved((ids) => [...ids, place.id])
    setNotices((list) => [...list, { id: `${place.id}-${Date.now()}`, text: `${place.name} is saved`, undo: { onClick: () => setSaved((ids) => ids.filter((id) => id !== place.id)) } }])
  }
  function signOut() {
    setStage('welcome')
    setView('explore')
    setDetail(false)
  }

  // The steps of setting up, the same three on each screen of the path.
  const steps = (current: number) => (
    <Steps aria-label="Setting up" orientation="horizontal" className="w-full" current={current} steps={[{ label: 'Account' }, { label: 'Your trips' }, { label: 'Alerts' }]} />
  )

  // 1. The first screen: it asks for one thing, how to go on. No fields here.
  if (stage === 'welcome') {
    return (
      <AppShell contentLabel={APP_NAME}>
        <CoverLayout
          picture={COVER}
          alt="A boat over clear water off a beach, seen from above"
          name={APP_NAME}
          start={<Button variant="ghost" size="sm" aria-label="Language: English">EN</Button>}
          end={<Button variant="ghost" size="sm" onAction={() => setStage('app')}>Skip</Button>}
          title="Go past the end of the map."
        >
          <Button className="w-full" onAction={() => { setName('Sam'); setStage('style') }}>Continue with Apple</Button>
          <Button variant="outline" className="w-full" onAction={() => { setName('Sam'); setStage('style') }}>Continue with Google</Button>
          <Button variant="outline" className="w-full" onAction={() => { setMode('signUp'); setStage('account') }}>
            <Icon name="mail" /> Continue with email
          </Button>
          <Column gap="xs" align="center">
            <Text variant="soft">
              Already a member?{' '}
              <Button variant="link" size="sm" onAction={() => { setMode('signIn'); setStage('account') }}>Log in</Button>
            </Text>
            <Text variant="note">By going on you agree to our Terms and Privacy.</Text>
          </Column>
        </CoverLayout>
      </AppShell>
    )
  }

  // 2. The address and a password, only when the person chose email.
  if (stage === 'account') {
    return (
      <AppShell contentLabel={mode === 'signIn' ? 'Log in' : 'Sign up'}>
        <Column gap="lg" pad="lg" width="prose">
          <Cluster>
            <Button variant="ghost" onAction={() => setStage('welcome')}><Icon name="back" /> Back</Button>
          </Cluster>
          <AuthForm
            mode={mode}
            askName
            title={mode === 'signIn' ? 'Welcome back' : 'Make an account'}
            description={mode === 'signIn' ? undefined : 'Your trips and saved places, on every device.'}
            onModeChange={setMode}
            onSubmit={(values) => { setName(values.name?.split(' ')[0] || 'Sam'); setStage(mode === 'signIn' ? 'app' : 'style') }}
          />
        </Column>
      </AppShell>
    )
  }

  // 3. One question about the person, to fill the first screen with places they would go to.
  if (stage === 'style') {
    return (
      <AppShell contentLabel="Your trips">
        <Page fit header={steps(1)} footer={<Button className="w-full" onAction={() => setStage('alerts')}>Continue</Button>}>
          <Column gap="lg">
            <Column gap="xs">
              <Heading size="page">How do you like to travel?</Heading>
              <Text variant="soft" as="p">We start from what you choose. You can change it in your profile.</Text>
            </Column>
            <ChoiceGroup id="farther-style" label="The way you travel">
              <ChoiceCards labelledBy="farther-style" columns={2}>
                {STYLES.map((item) => <ChoiceCard key={item.id} choice={style === item.id} name={item.name} note={item.note} onChoose={() => setStyle(item.id)} />)}
              </ChoiceCards>
            </ChoiceGroup>
          </Column>
        </Page>
      </AppShell>
    )
  }

  // 4. A permission, asked with its reason before the system's own question, and easy to refuse.
  if (stage === 'alerts') {
    return (
      <AppShell contentLabel="Alerts">
        <Page
          fit
          header={steps(2)}
          footer={
            <>
              <Button className="w-full" onAction={() => { setAlerts(true); setStage('app') }}>Turn on alerts</Button>
              <Button variant="ghost" className="w-full" onAction={() => setStage('app')}>Not now</Button>
            </>
          }
        >
          <Empty
            fill
            icon={<Icon name="notifications" />}
            title="Know when a fare drops"
            description="One alert when a flight to a place you saved costs less. Never more than one a week."
          />
        </Page>
      </AppShell>
    )
  }

  // The plan that costs: offered from the profile, with what it gives first and the price said whole.
  if (stage === 'plus') {
    return (
      <AppShell
        contentLabel={`${APP_NAME} Plus`}
        titleBar={<PageHead title={`${APP_NAME} Plus`} end={<Button variant="ghost" size="icon" aria-label="Close" onAction={() => setStage('app')}><Icon name="close" /></Button>} />}
      >
        <Page
          fit
          footer={
            <>
              <Button className="w-full" onAction={() => { setPlus(true); setStage('app'); setNotices((list) => [...list, { id: `plus-${Date.now()}`, text: 'Seven free days have started' }]) }}>Start seven free days</Button>
              <Text variant="note" as="p">Nothing is charged before {plan === 'year' ? 'the 13th: then €39.99 a year' : 'the 13th: then €3.99 a month'}. Cancel any time in Profile.</Text>
            </>
          }
        >
          <Column gap="lg">
            <ItemList aria-label="What Plus gives">
              <ItemRow plain leading={<Icon name="notifications" />} title="Alerts for every saved place" />
              <ItemRow plain leading={<Icon name="offline" />} title="Maps and plans without a signal" />
              <ItemRow plain leading={<Icon name="addUser" />} title="Plan a trip with four friends" />
            </ItemList>
            <ChoiceGroup id="farther-plan" label="Plan">
              <ChoiceCards labelledBy="farther-plan" columns={2}>
                {PLANS.map((item) => <ChoiceCard key={item.id} choice={plan === item.id} name={item.name} note={item.note} onChoose={() => setPlan(item.id)} />)}
              </ChoiceCards>
            </ChoiceGroup>
          </Column>
        </Page>
      </AppShell>
    )
  }

  // 5. Home: one trip is what the screen is about, large; the rest is a plain list.
  const next = style === 'slow' || style === 'family' ? PLACES[2] : PLACES[0]
  const explore = (
    <Column gap="lg" pad="lg" width="page">
      <ByWidth wide={<Column gap="xs"><Heading size="page">Hello, {name}</Heading><Text variant="muted">Where next?</Text></Column>} />
      <Card
        as="article"
        media={<Picture src={picture(next)} alt="" ratio="wide" />}
        title={next.name}
        description={next.line}
        end={<Badge variant="secondary">{next.nights} nights</Badge>}
        onClick={() => open(next)}
      >
        <Text variant="note">{next.country} · from €{next.from}</Text>
      </Card>
      <Section title="Places like it" icon={<Icon name="location" />}>
        <ItemList aria-label="Places like it">
          {PLACES.filter((place) => place !== next).map((place) => (
            <ItemRow key={place.id} leading={<Picture src={picture(place)} alt="" size="md" />} title={place.name} description={`${place.country} · ${place.nights} nights`} meta={`€${place.from}`} onClick={() => open(place)} />
          ))}
        </ItemList>
      </Section>
    </Column>
  )

  // 6. A list that is empty at first: the empty state says what goes there and how.
  const keptPlaces = PLACES.filter((place) => saved.includes(place.id))
  const savedView = keptPlaces.length > 0 ? (
    <Column gap="lg" pad="lg" width="page">
      <ByWidth wide={<Heading size="page">Saved</Heading>} />
      <ItemList aria-label="Saved places">
        {keptPlaces.map((place) => (
          <ItemRow key={place.id} leading={<Picture src={picture(place)} alt="" size="md" />} title={place.name} description={`${place.country} · ${place.nights} nights`} meta={`€${place.from}`} onClick={() => open(place)} />
        ))}
      </ItemList>
    </Column>
  ) : (
    <Empty
      fill
      icon={<Icon name="favorite" />}
      title="Nothing saved yet"
      description="Save a place from its page and it waits here, with its fares."
      action={<Button variant="outline" onAction={() => setView('explore')}>Explore places</Button>}
    />
  )

  // 7. The profile: who, the plan, the settings that take effect at once, the way out.
  const profile = (
    <Column gap="lg" pad="lg" width="prose">
      <ByWidth wide={<Heading size="page">Profile</Heading>} />
      <Card title={plus ? `${APP_NAME} Plus` : 'Try Plus free for seven days'} description={plus ? 'Seven free days, then the plan you chose.' : 'Alerts for every saved place, maps without a signal.'} onClick={plus ? undefined : () => setStage('plus')} end={plus ? <Badge tone="success">On</Badge> : <Icon name="chevron" />} />
      <Section title="Settings" icon={<Icon name="settings" />}>
        <Column gap="xs">
          <SettingRow label="Fare alerts" description="One a week at most" control={<Switch aria-label="Fare alerts" checked={alerts} onCheckedChange={setAlerts} />} />
          <SettingRow label="How you travel" description={STYLES.find((item) => item.id === style)?.name} onClick={() => setStage('style')} />
          <SettingRow label="Currency" description="Euro" />
        </Column>
      </Section>
      <DescriptionList values="end" aria-label="Account" items={[{ name: 'Name', value: name }, { name: 'Places saved', value: String(saved.length) }]} />
      <Button variant="outline" onAction={signOut}><Icon name="signOut" /> Sign out</Button>
    </Column>
  )

  const viewLabel = VIEWS.find((item) => item.id === view)?.label ?? APP_NAME
  return (
    <>
      <AppShell
        contentLabel={viewLabel}
        inspector={
          <Inspector
            title={opened.name}
            open={detail}
            onOpenChange={setDetail}
            footer={
              <>
                <Button variant="outline" onAction={() => keep(opened)}><Icon name="favorite" /> {kept ? 'Saved' : 'Save'}</Button>
                <Button onAction={() => setNotices((list) => [...list, { id: `fare-${Date.now()}`, text: `We will look for fares to ${opened.name}` }])}>Find fares</Button>
              </>
            }
          >
            <Column gap="lg">
              <Picture src={picture(opened)} alt="" ratio="wide" />
              <Column gap="xs">
                <Text variant="strong">{opened.line}</Text>
                <Text variant="note">{opened.country}</Text>
              </Column>
              <DescriptionList values="end" aria-label={`The trip to ${opened.name}`} items={[{ name: 'Nights', value: String(opened.nights) }, { name: 'From', value: `€${opened.from}` }, { name: 'Best months', value: 'June to August' }]} />
            </Column>
          </Inspector>
        }
        titleBar={
          <ByWidth
            wide={<TitleBar><Toolbar aria-label={APP_NAME}><ToolbarBrand name={APP_NAME} page={viewLabel} /><ToolbarSpacer /></Toolbar></TitleBar>}
            narrow={
              view === 'explore' ? <PageHead title={`Hello, ${name}`} description="Where next?" />
              : view === 'saved' ? <PageHead title="Saved" description={keptPlaces.length > 0 ? `${keptPlaces.length} places` : undefined} />
              : <PageHead title="Profile" description={name} />
            }
          />
        }
        sidebar={
          <ByWidth
            wide={
              <Sidebar aria-label="Views">
                <SidebarGroup>
                  {VIEWS.map((item) => <NavItem key={item.id} current={view === item.id} onClick={() => setView(item.id)} icon={<Icon name={item.icon} />}>{item.label}</NavItem>)}
                </SidebarGroup>
              </Sidebar>
            }
          />
        }
        bottomBar={
          <ByWidth
            narrow={
              <BottomTabs aria-label="Views" value={view} onValueChange={(id) => setView(id as ViewId)}>
                {VIEWS.map((item) => <BottomTab key={item.id} value={item.id} icon={<Icon name={item.icon} />}>{item.label}</BottomTab>)}
              </BottomTabs>
            }
          />
        }
      >
        {view === 'explore' ? explore : view === 'saved' ? savedView : profile}
      </AppShell>
      <Toasts items={notices} onDismiss={(id) => setNotices((list) => list.filter((item) => item.id !== id))} />
    </>
  )
}

// One thing in a window, another on a phone: the views in the sidebar or as tabs at the foot, the title bar or the
// screen's own head. The frame tells which (`useAppShell`), so the app follows its own width and not the window's.
function ByWidth({ wide = null, narrow = null }: { wide?: ReactNode; narrow?: ReactNode }) {
  return useAppShell().sidebar === 'drawer' ? narrow : wide
}
