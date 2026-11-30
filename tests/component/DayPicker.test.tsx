import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'
import { DayPicker } from '@/features/presence/DayPicker'

it('picks a whole day by default', async () => {
  const onChange = vi.fn()
  render(<DayPicker value={{ kind: 'full', code: 'P' }} onChange={onChange} />)

  expect(screen.getByRole('button', { name: 'Présentiel' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.click(screen.getByRole('button', { name: 'Télétravail' }))

  expect(onChange).toHaveBeenCalledWith({ kind: 'full', code: 'T' })
})

it('in half days, writes once both halves are chosen', async () => {
  const onChange = vi.fn()
  render(<DayPicker value={{ kind: 'empty' }} onChange={onChange} />)

  await userEvent.click(screen.getByRole('button', { name: 'Matin / après-midi' }))
  await userEvent.click(screen.getByRole('button', { name: 'Matin : Présentiel' }))
  expect(onChange).not.toHaveBeenCalled()
  await userEvent.click(screen.getByRole('button', { name: 'Après-midi : Télétravail' }))

  expect(onChange).toHaveBeenCalledWith({ kind: 'half', morning: 'P', afternoon: 'T' })
})

it('opens in half days on a half day already set, and goes back to whole days', async () => {
  render(<DayPicker value={{ kind: 'half', morning: 'T', afternoon: 'A' }} onChange={vi.fn()} />)

  expect(screen.getByRole('button', { name: 'Après-midi : Absent' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await userEvent.click(screen.getByRole('button', { name: 'Journée entière' }))
  expect(screen.getByRole('group', { name: 'Journée entière' })).toBeVisible()
})

it('clears the day', async () => {
  const onChange = vi.fn()
  render(<DayPicker value={{ kind: 'full', code: 'A' }} onChange={onChange} />)

  await userEvent.click(screen.getByRole('button', { name: 'Effacer' }))

  expect(onChange).toHaveBeenCalledWith({ kind: 'empty' })
})
