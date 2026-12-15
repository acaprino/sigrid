// Isolated bench for `RadioGroup` and `RadioGroupItem` (vertical with descriptions & disabled option,
// horizontal orientation with wrapping and RTL arrow reversal, disabled group, invalid state via FormField,
// controlled external reset, and narrow-container / mobile touch adaptivity).
import * as React from 'react'
import { Button, Cluster, Column, Heading, RadioGroup, RadioGroupItem, Separator, Text } from '../../src/primitives'
import { FormField } from '../../src/components'

const INITIAL_DELIVERY = 'daily'

export default function RadioGroupBench() {
  const [delivery, setDelivery] = React.useState(INITIAL_DELIVERY)
  const [deliveryChanges, setDeliveryChanges] = React.useState(0)
  const [density, setDensity] = React.useState('regular')
  const [lockedChanges, setLockedChanges] = React.useState(0)
  const [approval, setApproval] = React.useState('')
  const [invalid, setInvalid] = React.useState(true)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Radio group bench</Heading>
        <Text variant="muted" data-testid="radio-group-telemetry">
          delivery:{delivery} changes:{deliveryChanges} density:{density} locked:{lockedChanges} approval:{approval || 'none'}
        </Text>
      </Column>

      {/* Vertical controlled group with descriptions, a disabled option, and an external reset action. */}
      <Column gap="md">
        <Heading level={2}>Delivery cadence</Heading>
        <RadioGroup
          aria-label="Delivery cadence"
          value={delivery}
          onValueChange={(next) => {
            setDelivery(next)
            setDeliveryChanges((n) => n + 1)
          }}
          className="min-w-0"
        >
          <Column gap="xs" align="start">
            <RadioGroupItem value="instant" aria-describedby="delivery-instant-desc">
              Instant alerts
            </RadioGroupItem>
            <Text id="delivery-instant-desc" as="p" variant="note">
              Send a notification the moment an update arrives.
            </Text>
          </Column>
          <Column gap="xs" align="start">
            <RadioGroupItem value="daily" aria-describedby="delivery-daily-desc">
              Daily digest
            </RadioGroupItem>
            <Text id="delivery-daily-desc" as="p" variant="note">
              Bundle updates into one morning summary at 08:00.
            </Text>
          </Column>
          <Column gap="xs" align="start">
            <RadioGroupItem value="archive" disabled aria-describedby="delivery-archive-desc">
              Archive only
            </RadioGroupItem>
            <Text id="delivery-archive-desc" as="p" variant="note">
              Paused while workspace retention policy is locked.
            </Text>
          </Column>
          <Column gap="xs" align="start">
            <RadioGroupItem value="weekly" aria-describedby="delivery-weekly-desc">
              Weekly summary
            </RadioGroupItem>
            <Text id="delivery-weekly-desc" as="p" variant="note">
              Send one recap every Monday morning.
            </Text>
          </Column>
        </RadioGroup>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" onClick={() => setDelivery(INITIAL_DELIVERY)}>
            Reset delivery
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Horizontal orientation with disabled option and wrapping for narrow containers. */}
      <Column gap="md">
        <Heading level={2}>Row density</Heading>
        <RadioGroup
          aria-label="Row density"
          orientation="horizontal"
          value={density}
          onValueChange={setDensity}
          className="min-w-0 flex-wrap"
        >
          <RadioGroupItem value="compact">Compact</RadioGroupItem>
          <RadioGroupItem value="regular">Regular</RadioGroupItem>
          <RadioGroupItem value="locked" disabled>
            Locked
          </RadioGroupItem>
          <RadioGroupItem value="spacious">Spacious</RadioGroupItem>
        </RadioGroup>
      </Column>

      <Separator decorative />

      {/* Disabled group: every option is non-interactive and excluded from Tab order. */}
      <Column gap="md">
        <Heading level={2}>Disabled group</Heading>
        <RadioGroup
          aria-label="Retention tier"
          disabled
          defaultValue="standard"
          onValueChange={() => setLockedChanges((n) => n + 1)}
          className="min-w-0"
        >
          <RadioGroupItem value="standard">Standard retention (30 days)</RadioGroupItem>
          <RadioGroupItem value="extended">Extended retention (1 year)</RadioGroupItem>
        </RadioGroup>
      </Column>

      <Separator decorative />

      {/* Invalid state wired via FormField error alert and item invalid markers. */}
      <Column gap="md">
        <Heading level={2}>Invalid state</Heading>
        <FormField
          label="Approval policy"
          error={invalid ? 'Select an approval policy before publishing.' : undefined}
        >
          <RadioGroup
            aria-label="Approval policy"
            value={approval}
            onValueChange={setApproval}
            className="min-w-0"
          >
            <RadioGroupItem
              value="peer"
              aria-invalid={invalid || undefined}
              data-invalid={invalid ? '' : undefined}
            >
              Peer review
            </RadioGroupItem>
            <RadioGroupItem
              value="lead"
              aria-invalid={invalid || undefined}
              data-invalid={invalid ? '' : undefined}
            >
              Team lead sign-off
            </RadioGroupItem>
          </RadioGroup>
        </FormField>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" aria-pressed={invalid} onClick={() => setInvalid((v) => !v)}>
            Toggle invalid
          </Button>
        </Cluster>
      </Column>
    </Column>
  )
}
