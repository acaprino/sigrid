// Field Studio: a sample account, three setup steps and a workspace you can open, revisit and manage.
// A whole app in the toolkit's frame, written by hand (showcase/written/signup.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useId, useLayoutEffect, useRef, useState } from 'react'
import { WordsProvider, focusContent, useDesktopGuard, type WordsOverride } from '@acaprino/sigrid'
import { Button, Card, Cluster, Column, Heading, Icon, Input, Page, Section, Text } from '@acaprino/sigrid/primitives'
import { ConfirmDialog, DescriptionList, Empty, FormField, ItemList, ItemRow, Note, SettingRow } from '@acaprino/sigrid/components'
import { AppShell, Toolbar, ToolbarBrand, TitleBar, WindowControls } from '@acaprino/sigrid/layout'
import { AuthForm, ChoiceCard, ChoiceCards, ChoiceGroup, Wizard, type AuthMode, type AuthValues, type WizardStep } from '@acaprino/sigrid/assemblies'
import { DRAG_REGION, readHost, useWindowControls } from '@acaprino/sigrid/tauri'

type Stage = 'account' | 'setup' | 'ready' | 'workspace' | 'settings'
type Plan = 'personal' | 'team'
type Workspace = { name: string; plan: Plan; projects: readonly string[] }

const APP_NAME = 'Field Studio'
const DEMO_EMAIL = 'sam@example.test'
const DEMO_PASSWORD = 'sample-pass'
const EXISTING_WORKSPACE: Workspace = { name: 'Cedar Workshop', plan: 'team', projects: [] }
const PLAN_IDS: readonly Plan[] = ['personal', 'team']
const PLANS: Record<Plan, { name: string; detail: string; price: string }> = {
  personal: { name: 'Personal', detail: 'One person and three projects.', price: 'Free' },
  team: { name: 'Team', detail: 'Ten people and unlimited projects.', price: '€12/month' },
}
const DEMO_WORDS: WordsOverride = {
  auth: {
    email: 'Sample email',
    password: 'Sample password',
    sendLink: 'Create a sample link',
    sentTitle: 'Your sample link is ready',
    sentText: (email) => `Open the demo link below to sign in as ${email}.`,
  },
}

const HOST = readHost()

export function App() {
  const [stage, setStage] = useState<Stage>('account')
  const [mode, setMode] = useState<AuthMode>('signUp')
  const [error, setError] = useState<string>()
  const [linkReady, setLinkReady] = useState(false)
  const [step, setStep] = useState(0)
  const [draftName, setDraftName] = useState('')
  const [draftPlan, setDraftPlan] = useState<Plan>('personal')
  const [savedWorkspace, saveWorkspace] = useState<Workspace | null>(EXISTING_WORKSPACE)
  const [deleting, setDeleting] = useState(false)
  const [accountDeleted, setAccountDeleted] = useState(false)
  const planLabel = useId()
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const sampleLink = useRef<HTMLButtonElement>(null)
  const previousStage = useRef(stage)
  useDesktopGuard(HOST.ownWindow)
  const windowControls = useWindowControls({ enabled: HOST.ownWindow })

  // Focus the destination only when the user enters it. Wizard handles focus between its own steps.
  useLayoutEffect(() => {
    if (previousStage.current === stage) return
    previousStage.current = stage
    stepHeading.current?.focus()
  }, [stage])
  useLayoutEffect(() => {
    if (linkReady) sampleLink.current?.focus()
  }, [linkReady])

  function changeMode(next: AuthMode) {
    setMode(next)
    setLinkReady(false)
    setError(undefined)
  }

  function enterAccount(selectedMode: AuthMode) {
    setError(undefined)
    setAccountDeleted(false)
    setLinkReady(false)
    setStage(selectedMode === 'signUp' || !savedWorkspace ? 'setup' : 'workspace')
  }

  function submitAccount(values: AuthValues, submittedMode: AuthMode) {
    if (values.email.toLowerCase() !== DEMO_EMAIL) {
      setError(`Use ${DEMO_EMAIL} for this demo.`)
      return
    }
    if (submittedMode !== 'link' && values.password !== DEMO_PASSWORD) {
      setError(`Use the sample password ${DEMO_PASSWORD}.`)
      return
    }
    if (submittedMode === 'link') {
      setError(undefined)
      setLinkReady(true)
      return
    }
    enterAccount(submittedMode)
  }

  function returnToAccount(next: AuthMode) {
    changeMode(next)
    setStage('account')
  }

  const name = draftName.trim()
  const plan = PLANS[draftPlan]
  const workspace = savedWorkspace ?? EXISTING_WORKSPACE
  const steps: readonly WizardStep[] = [
    { id: 'name', label: 'Workspace', title: 'Name your workspace', description: 'This name appears at the top of your projects.', canContinue: name !== '', blockedReason: 'Enter a workspace name first.' },
    { id: 'plan', label: 'Plan', title: 'Choose a plan', description: 'Both plans are available to try in this demo.' },
    { id: 'review', label: 'Review', title: 'Review your workspace', description: 'Check the details before you create it.' },
  ]

  let content
  if (stage === 'account') {
    content = (
      <Column gap="lg" pad="xl" align="center">
        <Card pad="lg">
          {/* The screen's one h1, and where the focus lands on the way back to it; the form's title sits under it. */}
          <Heading ref={stepHeading} tabIndex={-1} size="label" level={1}>{APP_NAME} demo</Heading>
          {accountDeleted ? <Note tone="success" title="Demo workspace deleted" /> : null}
          <WordsProvider words={DEMO_WORDS}>
            <AuthForm
              mode={mode}
              headingLevel={2}
              description={mode === 'link' ? `Use ${DEMO_EMAIL} to create a sample link here.` : `Use the demo account or enter ${DEMO_EMAIL} and ${DEMO_PASSWORD}.`}
              providers={mode === 'link' ? undefined : [{ id: 'demo', name: 'demo account', icon: 'account' }]}
              onProvider={() => enterAccount(mode)}
              onModeChange={changeMode}
              onForgot={() => changeMode('link')}
              onSubmit={submitAccount}
              error={error}
              sentTo={linkReady ? DEMO_EMAIL : undefined}
            />
          </WordsProvider>
          {mode === 'link' ? (
            <Cluster>
              {linkReady ? <Button ref={sampleLink} morph confirmText="Opening…" onAction={async () => { await new Promise((resolve) => setTimeout(resolve, 400)); enterAccount('signIn') }}>Open sample link</Button> : null}
              <Button variant="ghost" onAction={() => changeMode('signIn')}>Back to sign in</Button>
            </Cluster>
          ) : null}
        </Card>
        <Text variant="note" as="p">Account details and plan choices stay in this demo.</Text>
      </Column>
    )
  } else if (stage === 'setup') {
    content = (
      <Column width="prose" gap="xl" pad="xl">
        <Heading ref={stepHeading} tabIndex={-1} size="page">Set up your workspace</Heading>
        <Wizard
          label="Workspace setup"
          steps={steps}
          current={step}
          onCurrentChange={setStep}
          finishLabel="Create workspace"
          onFinish={() => {
            saveWorkspace({ name, plan: draftPlan, projects: [] })
            setStep(0)
            setDraftName('')
            setDraftPlan('personal')
            setStage('ready')
          }}
        >
          {(current) => {
            if (current.id === 'name') {
              return (
                <FormField label="Workspace name" required help="Needed to go on. You can change it later.">
                  <Input value={draftName} placeholder="e.g. Cedar Workshop" maxLength={48} onChange={(event) => setDraftName(event.target.value)} />
                </FormField>
              )
            }
            if (current.id === 'plan') {
              return (
                <ChoiceGroup id={planLabel} label="Available plans" hint="Sample prices for the demo.">
                  <ChoiceCards labelledBy={planLabel} columns={2}>
                    {PLAN_IDS.map((id) => (
                      <ChoiceCard key={id} choice={draftPlan === id} name={PLANS[id].name} note={`${PLANS[id].price} · ${PLANS[id].detail}`} onChoose={() => setDraftPlan(id)} />
                    ))}
                  </ChoiceCards>
                </ChoiceGroup>
              )
            }
            return (
              <Card>
                <DescriptionList aria-label="Workspace details" items={[
                  { name: 'Workspace', value: name },
                  { name: 'Account', value: DEMO_EMAIL },
                  { name: 'Plan', value: `${plan.name} · ${plan.price}` },
                ]} />
              </Card>
            )
          }}
        </Wizard>
        {/* The wizard's own «Back» is the one way back through the steps; this leaves the path for the account form. */}
        <Cluster>
          <Button variant="ghost" onAction={() => returnToAccount('signUp')}>Use another account</Button>
        </Cluster>
      </Column>
    )
  } else if (stage === 'ready') {
    content = (
      <Page fit>
        <Empty
          fill
          icon={<Icon name="check" />}
          title={<Heading ref={stepHeading} tabIndex={-1} size="page">Your workspace is ready</Heading>}
          description={<Text as="p" variant="soft" pre>{`${workspace.name} is on the ${PLANS[workspace.plan].name} plan.`}</Text>}
          action={<Button onAction={() => setStage('workspace')}>Open workspace</Button>}
        />
      </Page>
    )
  } else if (stage === 'workspace') {
    const full = workspace.plan === 'personal' && workspace.projects.length === 3
    const newProject = (
      <Button
        variant="outline"
        disabled={full}
        disabledReason="The Personal plan holds three projects"
        onAction={() => {
          saveWorkspace({ ...workspace, projects: [...workspace.projects, `Sample project ${workspace.projects.length + 1}`] })
          // The first project takes the place of the empty state and of its button.
          if (!workspace.projects.length) focusContent()
        }}
      >
        New project
      </Button>
    )
    content = (
      <Column width="page" gap="xl" pad="xl">
        <Column gap="xs">
          <Heading ref={stepHeading} tabIndex={-1} size="page" truncate>{workspace.name}</Heading>
          <Text variant="soft" as="p">{PLANS[workspace.plan].name} plan</Text>
        </Column>
        <Section title="Projects" icon={<Icon name="folder" />}>
          <Card>
            {workspace.projects.length ? (
              <ItemList aria-label="Projects" divided>
                {workspace.projects.map((project) => <ItemRow key={project} title={project} />)}
              </ItemList>
            ) : (
              <Empty title="No projects yet" description="Start with a sample one." action={newProject} />
            )}
          </Card>
          {workspace.projects.length ? <Cluster>{newProject}</Cluster> : null}
        </Section>
        <SettingRow label="Workspace settings" description="Plan, account and demo data" onClick={() => setStage('settings')} />
      </Column>
    )
  } else {
    content = (
      <Column width="prose" gap="xl" pad="xl">
        <Cluster>
          <Button variant="ghost" onAction={() => setStage('workspace')}>
            <Icon name="back" /> Workspace
          </Button>
        </Cluster>
        <Heading ref={stepHeading} tabIndex={-1} size="page">Workspace settings</Heading>
        <Section title="Account" icon={<Icon name="account" />}>
          <DescriptionList items={[
            { name: 'Sample email', value: DEMO_EMAIL },
            { name: 'Workspace', value: workspace.name },
            { name: 'Plan', value: PLANS[workspace.plan].name },
          ]} />
        </Section>
        <Cluster>
          <Button variant="outline" onAction={() => returnToAccount('signIn')}>Sign out</Button>
          <Button variant="ghost" onAction={() => setDeleting(true)}>Delete demo workspace</Button>
        </Cluster>
        <ConfirmDialog
          open={deleting}
          onOpenChange={setDeleting}
          title="Delete the demo workspace?"
          description={`${workspace.name} and its setup choices will be cleared from this session.`}
          confirmLabel="Delete demo workspace"
          onConfirm={() => {
            setDeleting(false)
            saveWorkspace(null)
            setStep(0)
            setDraftName('')
            setDraftPlan('personal')
            setAccountDeleted(true)
            returnToAccount('signUp')
          }}
        />
      </Column>
    )
  }

  return (
    <AppShell
      desktop={HOST.ownWindow}
      contentLabel={APP_NAME}
      titleBar={
        <TitleBar dragProps={HOST.ownWindow ? DRAG_REGION : undefined} windowControls={HOST.ownWindow ? <WindowControls {...windowControls} /> : undefined}>
          <Toolbar aria-label={APP_NAME}>
            <ToolbarBrand name={APP_NAME} />
          </Toolbar>
        </TitleBar>
      }
    >
      {content}
    </AppShell>
  )
}
