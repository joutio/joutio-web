import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { showDialog } from './dialog'
import { DialogHost } from './dialog-host'

const press = (name: string) => act(async () => void fireEvent.click(screen.getByRole('button', { name })))

describe('DialogHost', () => {
  afterEach(cleanup)

  it('closes a confirmation on the choice', async () => {
    render(<DialogHost />)
    act(() => showDialog({ title: 'Ne plus suivre ?', actions: [{ label: 'Confirmer', onClick: () => undefined }] }))

    await press('Confirmer')

    expect(screen.queryByRole('alertdialog')).toBeNull()
  })

  it('waits for the answer when the action returns a promise', async () => {
    let answer = () => {}
    const remove = () => new Promise<void>((resolve) => (answer = resolve))
    render(<DialogHost />)
    act(() => showDialog({ title: 'Supprimer ?', actions: [{ label: 'Supprimer', onClick: remove }] }))

    await press('Supprimer')
    expect(screen.getByRole('button', { name: 'Supprimer' }).getAttribute('aria-busy')).toBe('true')

    await act(async () => answer())
    expect(screen.queryByRole('alertdialog')).toBeNull()
  })
})
