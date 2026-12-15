import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { ChipsInput, FieldGroup, FieldRow } from '../src/components'

const LABELS = ['home', 'work', 'errands']

function Labels({ openOnClick }: { openOnClick?: boolean }) {
  return (
    <FieldGroup>
      <FieldRow label="Labels">
        <ChipsInput value={['work']} onChange={() => {}} suggestions={LABELS} openOnClick={openOnClick} placeholder="No labels" />
      </FieldRow>
    </FieldGroup>
  )
}

test('with openOnClick a click on the text box opens the suggestions, without the ones already chosen', async () => {
  render(<Labels openOnClick />)
  fireEvent.click(screen.getByRole('combobox', { name: 'Labels' }))
  await waitFor(() => expect(screen.getAllByRole('option').map((o) => o.textContent)).toEqual(['home', 'errands']))
})

test('without openOnClick the suggestions wait for something typed', async () => {
  render(<Labels />)
  fireEvent.click(screen.getByRole('combobox', { name: 'Labels' }))
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.queryByRole('option')).toBeNull()
})
