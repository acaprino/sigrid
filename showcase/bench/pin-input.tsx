// Isolated bench for `PinInput` (4-digit OTP with keyboard/paste/errorKey recoil/async rejection,
// masked secret PIN, alphanumeric invite code, and disabled locked code).
import * as React from 'react'
import { Button, Cluster, Column, Heading, PinInput, Separator, Text } from '../../src/primitives'

export default function PinInputBench() {
  const [otp, setOtp] = React.useState('')
  const [pinErr, setPinErr] = React.useState<string | undefined>(undefined)
  const [pinKey, setPinKey] = React.useState(0)
  const [status, setStatus] = React.useState<'idle' | 'verified' | 'rejected'>('idle')
  const [completeCount, setCompleteCount] = React.useState(0)

  const [masked, setMasked] = React.useState('')
  const [alpha, setAlpha] = React.useState('')

  const handleOtpComplete = React.useCallback((code: string) => {
    setCompleteCount((n) => n + 1)
    if (code === '4913') {
      setPinErr(undefined)
      setStatus('verified')
      return true
    }
    if (code === '1111') {
      // A slow verifier that only answers: the part alone must drop this verdict once the code has changed.
      return new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 400))
    }
    if (code === '9999') {
      return new Promise<boolean>((resolve) => {
        setTimeout(() => {
          setPinErr('Wrong code')
          setPinKey((n) => n + 1)
          setStatus('rejected')
          resolve(false)
        }, 40)
      })
    }
    setPinErr('Wrong code')
    setPinKey((n) => n + 1)
    setStatus('rejected')
    return false
  }, [])

  return (
    <Column gap="lg">
      <Column gap="xs">
        <Heading level={1}>PinInput bench</Heading>
        <Text variant="muted" data-testid="pin-telemetry">
          otp:{otp || 'empty'} status:{status} completes:{completeCount} errorKey:{pinKey} masked:{masked || 'empty'} alpha:{alpha || 'empty'}
        </Text>
      </Column>

      {/* Primary 4-digit OTP verification (mirrors legacy `test/interaction.test.tsx` + errorKey recoil & async refusal). */}
      <Column gap="md" data-testid="otp-section">
        <Heading level={2}>Verification code</Heading>
        <PinInput
          label="OTP code"
          length={4}
          otp
          animated
          value={otp}
          onValueChange={(next) => {
            setOtp(next)
            if (next.length < 4 && status === 'verified') setStatus('idle')
          }}
          onComplete={handleOtpComplete}
          invalid={Boolean(pinErr)}
          error={pinErr}
          errorKey={pinKey}
        />
        <Cluster gap="sm" wrap>
          <Button variant="outline" size="sm" onClick={() => setPinKey((n) => n + 1)}>
            Re-validate
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setOtp('')
              setPinErr(undefined)
              setStatus('idle')
            }}
          >
            Clear code
          </Button>
        </Cluster>
      </Column>

      <Separator decorative />

      {/* Masked secret PIN (`type="password"`, `otp={false}`). */}
      <Column gap="md" data-testid="masked-section">
        <Heading level={2}>Masked PIN</Heading>
        <PinInput
          label="Vault PIN"
          length={4}
          mask
          otp={false}
          value={masked}
          onValueChange={setMasked}
        />
      </Column>

      <Separator decorative />

      {/* Alphanumeric code (`type="alphanumeric"`, `otp={false}`). */}
      <Column gap="md" data-testid="alpha-section">
        <Heading level={2}>Alphanumeric code</Heading>
        <PinInput
          label="Invite code"
          length={4}
          type="alphanumeric"
          otp={false}
          value={alpha}
          onValueChange={setAlpha}
        />
      </Column>

      <Separator decorative />

      {/* Disabled prefilled code. */}
      <Column gap="md" data-testid="disabled-section">
        <Heading level={2}>Disabled code</Heading>
        <PinInput label="Locked code" length={4} value="8204" disabled />
      </Column>
    </Column>
  )
}
