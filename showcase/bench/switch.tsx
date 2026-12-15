// Isolated bench for `Switch` (controlled/uncontrolled, keyboard Space, disabled, invalid, custom color accents,
// opt-in bouncy + size="lg", interaction sound cues, and narrow-container long label wrapping).
import * as React from 'react'
import { Button, Cluster, Column, Heading, Separator, Switch, Text } from '../../src/primitives'

export default function SwitchBench() {
  const [controlled, setControlled] = React.useState(false)
  const [changeCount, setChangeCount] = React.useState(0)
  const [uncontrolledSeen, setUncontrolledSeen] = React.useState(true)
  const [disabledChanges, setDisabledChanges] = React.useState(0)
  const [invalid, setInvalid] = React.useState(true)
  const [invalidChecked, setInvalidChecked] = React.useState(false)
  const [bouncyOn, setBouncyOn] = React.useState(false)

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>Switch bench</Heading>
        <Text variant="muted" data-testid="switch-telemetry">
          controlled:{String(controlled)} uncontrolled:{String(uncontrolledSeen)} changes:{changeCount} disabled:{disabledChanges} bouncy:{String(bouncyOn)}
        </Text>
      </Column>

      {/* Core states: controlled, uncontrolled, disabled and invalid (zero solid buttons to satisfy R3). */}
      <Column gap="xl">
        <Heading level={2}>Core states</Heading>
        <Column gap="xl" align="start">
          <Switch
            checked={controlled}
            onCheckedChange={(next) => {
              setControlled(next)
              setChangeCount((n) => n + 1)
            }}
          >
            Automatic backups
          </Switch>
          <Switch defaultChecked onCheckedChange={setUncontrolledSeen}>
            Email notifications
          </Switch>
          <Switch disabled onCheckedChange={() => setDisabledChanges((n) => n + 1)}>
            Maintenance lock
          </Switch>
          <Switch
            invalid={invalid || undefined}
            checked={invalidChecked}
            onCheckedChange={setInvalidChecked}
          >
            Accept terms
          </Switch>
        </Column>
        <Cluster gap="md" wrap>
          <Button variant="outline" size="sm" onClick={() => setControlled((v) => !v)}>
            Flip controlled
          </Button>
          <Button variant="outline" size="sm" aria-pressed={invalid} onClick={() => setInvalid((v) => !v)}>
            Toggle invalid
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Opt-in bouncy spring + size="lg" vs plain default switch */}
      <Column gap="md">
        <Heading level={2}>Bouncy and size</Heading>
        <Column gap="xl" align="start">
          <Switch
            bouncy
            size="lg"
            checked={bouncyOn}
            onCheckedChange={setBouncyOn}
            aria-label="Living room"
          />
          <Switch aria-label="Plain switch" />
        </Column>
      </Column>

      <Separator decorative />

      {/* Custom accent colours (named hue and custom hex vs default accent) */}
      <Column gap="md">
        <Heading level={2}>Custom accents</Heading>
        <Column gap="xl" align="start">
          <Switch defaultChecked>Default accent</Switch>
          <Switch defaultChecked color="red">Red accent</Switch>
          <Switch defaultChecked color="#0f766e">Teal hex accent</Switch>
        </Column>
      </Column>

      <Separator decorative />

      {/* Long wrapping label for narrow container adaptivity */}
      <Column gap="md">
        <Heading level={2}>Long wrapping label</Heading>
        <Switch defaultChecked>
          Automatically synchronize offline field recordings and encrypted workspace attachments whenever unmetered Wi-Fi becomes available
        </Switch>
      </Column>
    </Column>
  )
}
