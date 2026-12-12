// Pocket Ledger: review a bill, record a sample payment and find the receipt in the same navigation on any screen.
// A whole app in the toolkit's frame, written by hand (showcase/written/wallet.tsx) and run in the showcase. It is `src/App.tsx`
// of a project; where it runs and its window come from `@acaprino/sigrid/tauri`.
import { useState } from 'react'
import { Badge, Button, Card, Cluster, Column, Heading, Icon, Progress, Section, Split, Switch, Text, type IconName } from '@acaprino/sigrid/primitives'
import { ConfirmDialog, CopyButton, DescriptionList, Empty, HubGrid, ItemList, ItemRow, Metric, Note, SettingRow } from '@acaprino/sigrid/components'
import { AppShell, NavItem, NavPages, Sidebar, SidebarGroup, TitleBar, Toolbar, ToolbarBrand, useAppShell, type NavPage } from '@acaprino/sigrid/layout'

const DESTINATIONS = [
  { id: 'pay', title: 'Pay', icon: 'send' },
  { id: 'bills', title: 'Bills', icon: 'tasks' },
  { id: 'rewards', title: 'Rewards', icon: 'thumbUp' },
  { id: 'activity', title: 'Activity', icon: 'history' },
  { id: 'settings', title: 'Settings', icon: 'settings' },
] as const satisfies readonly (NavPage & { icon: IconName })[]

const [PAY, BILLS_PAGE, , ACTIVITY] = DESTINATIONS
const APP_NAME = 'Pocket Ledger'
const HOME = { id: 'home', title: APP_NAME }
const NOTIFICATIONS = { id: 'notifications', title: 'Notifications' }
const PRIVACY = { id: 'privacy', title: 'Privacy' }

// The dates are counted from today, so the bills to pay are always ahead and the payments made behind.
const longDate = new Intl.DateTimeFormat('en-IE', { day: 'numeric', month: 'long', year: 'numeric' })
const fromToday = (days: number) => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return longDate.format(date)
}

const BILLS = [
  { id: 'power', title: 'Electricity', payee: 'Northstar Energy', due: fromToday(3), cents: 6400, reference: 'NE-4821' },
  { id: 'water', title: 'Water', payee: 'City Water', due: fromToday(11), cents: 3100, reference: 'CW-7892' },
  { id: 'internet', title: 'Internet', payee: 'Cedar Fibre', due: fromToday(19), cents: 2900, reference: 'CF-1845' },
] as const

type Bill = typeof BILLS[number]
type Entry = { id: string; title: string; description: string; reference: string; cents: number }
const PAST_ENTRIES: readonly Entry[] = [
  { id: 'top-up', title: 'Wallet top-up', description: fromToday(-11), reference: 'WL-7014', cents: 20000 },
  { id: 'last-internet', title: 'Cedar Fibre', description: fromToday(-21), reference: 'CF-1732', cents: -2900 },
]

const OPENING_BALANCE = 24800
const STARTING_POINTS = 380
const REWARD_TARGET = 500
const currency = new Intl.NumberFormat('en-IE', { ['style']: 'currency', currency: 'EUR' })
const money = (cents: number) => currency.format(cents / 100)
const billPage = (bill: Bill): NavPage => ({ id: `bill:${bill.id}`, title: 'Review payment' })
const receiptPage = (entry: Entry): NavPage => ({ id: `receipt:${entry.id}`, title: entry.cents < 0 ? 'Payment receipt' : 'Top-up receipt' })

// Keep the identifying facts first, in the same order, from review to receipt.
function transactionFacts(name: string, cents: number, reference: string, topUp = false) {
  return [
    { name: topUp ? 'Transaction' : 'Payee', value: name },
    { name: 'Amount', value: <Text variant="strong">{money(Math.abs(cents))}</Text> },
    { name: 'Reference', value: reference, code: true },
  ]
}

export function App() {
  const [path, setPath] = useState<readonly NavPage[]>([])

  return (
    <AppShell
      contentLabel={APP_NAME}
      titleBar={<WalletTitleBar />}
      sidebar={<WalletSidebar current={path[0]?.id ?? PAY.id} onSelect={(page) => setPath([page])} />}
    >
      <WalletPages path={path} setPath={setPath} />
    </AppShell>
  )
}

function WalletTitleBar() {
  if (useAppShell().sidebar === 'drawer') return null
  return (
    <TitleBar>
      <Toolbar aria-label={APP_NAME}>
        <ToolbarBrand name={APP_NAME} />
        <Badge variant="secondary">Demo</Badge>
      </Toolbar>
    </TitleBar>
  )
}

function WalletSidebar({ current, onSelect }: { current: string; onSelect: (page: NavPage) => void }) {
  if (useAppShell().sidebar === 'drawer') return null
  return (
    <Sidebar aria-label="Wallet destinations">
      <SidebarGroup>
        {DESTINATIONS.map((page) => (
          <NavItem key={page.id} current={current === page.id} onClick={() => onSelect(page)} icon={<Icon name={page.icon} />}>
            {page.title}
          </NavItem>
        ))}
      </SidebarGroup>
    </Sidebar>
  )
}

function WalletPages({ path, setPath }: { path: readonly NavPage[]; setPath: (path: readonly NavPage[]) => void }) {
  const narrow = useAppShell().sidebar === 'drawer'
  const [payments, setPayments] = useState<readonly Entry[]>([])
  const [showBalance, setShowBalance] = useState(true)
  const [dueReminders, setDueReminders] = useState(true)
  const [paymentReminders, setPaymentReminders] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [pageOrigin, setPageOrigin] = useState<HTMLElement | null>(null)

  const branch = narrow || path.length > 0 ? path : [PAY]
  const current = branch[branch.length - 1] ?? HOME
  const pages = narrow ? [HOME, ...branch] : branch
  const unpaid = BILLS.filter((bill) => !payments.some((payment) => payment.id === bill.id))
  const nextBill = unpaid[0]
  const activity = [...payments, ...PAST_ENTRIES]
  const paidCents = payments.reduce((total, entry) => total - entry.cents, 0)
  const balance = OPENING_BALANCE - paidCents
  const points = STARTING_POINTS + paidCents / 100
  const reachedReward = points >= REWARD_TARGET
  const go = (page: NavPage, origin?: HTMLElement | null) => {
    setPageOrigin(origin ?? null)
    setPath([...branch, page])
  }
  const back = (target: NavPage) => {
    setConfirming(false)
    setPageOrigin(null)
    setPath(target.id === HOME.id ? [] : branch.slice(0, branch.findIndex((page) => page.id === target.id) + 1))
  }

  function recordPayment(bill: Bill) {
    if (bill.cents > balance || !unpaid.includes(bill)) return
    const receipt: Entry = { id: bill.id, title: bill.payee, description: 'Recorded in this session', reference: bill.reference, cents: -bill.cents }
    setPayments((entries) => entries.some((entry) => entry.id === receipt.id) ? entries : [receipt, ...entries])
    setConfirming(false)
    setPath([...branch.slice(0, -1), receiptPage(receipt)])
  }

  const balanceCard = (
    <Metric size="lg" label="Available balance" value={showBalance ? money(balance) : 'Hidden'} caption="Demo wallet" variant="quiet" />
  )

  const bill = BILLS.find((candidate) => billPage(candidate).id === current.id)
  const receipt = activity.find((entry) => receiptPage(entry).id === current.id)

  let content
  if (current.id === HOME.id) {
    content = (
      <>
        {balanceCard}
        <HubGrid
          aria-label="Wallet destinations"
          items={DESTINATIONS.map((page) => ({ id: page.id, label: page.title, icon: <Icon name={page.icon} /> }))}
          onSelect={(id) => {
            const page = DESTINATIONS.find((destination) => destination.id === id)
            if (page) setPath([page])
          }}
        />
      </>
    )
  } else if (current.id === PAY.id) {
    content = (
      <>
        {balanceCard}
        <Section title="Next bill" icon={<Icon name="tasks" />}>
          {nextBill ? (
            <Card as="article" aria-label="Next bill">
              <Split>
                <Column gap="xs">
                  <Heading size="card">{nextBill.payee}</Heading>
                  <Text variant="soft">{nextBill.title}</Text>
                </Column>
                <Badge tone="spot">Due {nextBill.due}</Badge>
              </Split>
              <Split>
                <Text variant="strong">{money(nextBill.cents)}</Text>
                <Button onAction={() => go(billPage(nextBill))}>Review payment</Button>
              </Split>
            </Card>
          ) : <Note tone="success" title="All bills paid">The receipts are available in Activity.</Note>}
        </Section>
      </>
    )
  } else if (current.id === BILLS_PAGE.id) {
    content = (
      <Section title="Upcoming payments" icon={<Icon name="date" />}>
        {unpaid.length ? (
          <ItemList flush aria-label="Unpaid bills">
            {unpaid.map((entry) => (
              <ItemRow key={entry.id} title={entry.payee} description={entry.title} facts={[{ text: `Due ${entry.due}` }]} meta={money(entry.cents)} onClick={() => go(billPage(entry))} />
            ))}
          </ItemList>
        ) : <Empty title="No unpaid bills" description="Find your payment receipts in Activity." />}
      </Section>
    )
  } else if (current.id === 'rewards') {
    content = (
      <Section title="Bill payment rewards" icon={<Icon name="thumbUp" />}>
        <Metric label="Points available" value={points} caption="Earn 1 point per €1 paid in this demo." variant="quiet" />
        <Progress aria-label="Progress towards the next reward" value={points} max={REWARD_TARGET} valueText={reachedReward ? 'Goal reached' : `${points} of ${REWARD_TARGET} points`} showValue />
        {reachedReward ? (
          <Note title="You reached the €5 bill credit" tone="success" />
        ) : (
          <Text as="p" variant="soft">At 500 points, you qualify for a €5 bill credit.</Text>
        )}
      </Section>
    )
  } else if (current.id === ACTIVITY.id) {
    content = (
      <ItemList flush aria-label="Recent wallet activity">
        {activity.map((entry) => (
          <ItemRow
            key={entry.id}
            title={entry.title}
            description={entry.description}
            leading={<Icon name={entry.cents < 0 ? 'send' : 'plus'} />}
            meta={entry.cents > 0 ? `+${money(entry.cents)}` : money(entry.cents)}
            onClick={() => go(receiptPage(entry))}
          />
        ))}
      </ItemList>
    )
  } else if (current.id === 'settings') {
    content = (
      <Column gap="xs">
        <SettingRow label="Notifications" description="Bill reminders and payment updates" onClick={() => go(NOTIFICATIONS)} />
        <SettingRow label="Privacy" description="Choose when to show your balance" onClick={() => go(PRIVACY)} />
      </Column>
    )
  } else if (current.id === NOTIFICATIONS.id) {
    content = (
      <Column gap="xs">
        <SettingRow label="Bill reminders" description="Before a bill comes due" control={<Switch bouncy aria-label="Bill reminders" checked={dueReminders} onCheckedChange={setDueReminders} />} />
        <SettingRow label="Payment updates" description="When a payment is recorded" control={<Switch bouncy aria-label="Payment updates" checked={paymentReminders} onCheckedChange={setPaymentReminders} />} />
        <Text as="p" variant="note">These preferences apply to this demo session.</Text>
      </Column>
    )
  } else if (current.id === PRIVACY.id) {
    content = (
      <SettingRow label="Show available balance" description="Display the amount on your wallet overview" control={<Switch bouncy aria-label="Show available balance" checked={showBalance} onCheckedChange={setShowBalance} />} />
    )
  } else if (bill) {
    content = (
      <>
        <Card as="section" aria-label="Payment details">
          <DescriptionList items={[
            ...transactionFacts(bill.payee, bill.cents, bill.reference),
            { name: 'Bill', value: bill.title },
            { name: 'Due', value: bill.due },
            { name: 'From', value: 'Demo wallet' },
          ]} />
        </Card>
        <Cluster>
          <Button
            disabled={balance < bill.cents}
            disabledReason={balance < bill.cents ? 'The demo wallet balance is too low.' : undefined}
            onAction={() => setConfirming(true)}
          >Pay bill</Button>
        </Cluster>
        <ConfirmDialog
          open={confirming}
          onOpenChange={setConfirming}
          title={`Pay ${money(bill.cents)} to ${bill.payee}?`}
          description="This records a sample transaction in your demo wallet."
          confirmLabel={`Pay ${money(bill.cents)}`}
          destructive={false}
          onConfirm={() => recordPayment(bill)}
        />
      </>
    )
  } else if (receipt) {
    content = (
      <>
        <Card as="section" aria-label="Receipt details">
          <DescriptionList items={[
            ...transactionFacts(receipt.title, receipt.cents, receipt.reference, receipt.cents > 0),
            { name: 'Date', value: receipt.description },
          ]} />
        </Card>
        <Note tone="success" title={receipt.cents < 0 ? 'Payment recorded' : 'Top-up recorded'} />
        <Cluster>
          <CopyButton value={receipt.reference} label="Copy reference" copiedLabel="Copied" showLabel confirmFill variant="outline" />
          {branch[0]?.id !== ACTIVITY.id ? (
            <Button onAction={() => setPath([ACTIVITY])}>View activity</Button>
          ) : null}
        </Cluster>
      </>
    )
  }

  return (
    <NavPages pages={pages} onBack={back} origin={pageOrigin}>
      <Column gap="xl" width="page">{content}</Column>
    </NavPages>
  )
}
