import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Dialog } from './dialog'

describe('Dialog', () => {
  afterEach(cleanup)

  it('spins only the pressed action and closes once it has answered', async () => {
    let answer = () => {}
    const onClose = vi.fn()
    const remove = () => new Promise<void>((resolve) => (answer = resolve))
    render(<Dialog open onClose={onClose} title="Retirer ?" actions={[{ label: 'Retirer', onClick: remove }, { label: 'Annuler', onClick: onClose }]} />)
    const pressed = screen.getByRole('button', { name: 'Retirer' })
    const other = screen.getByRole('button', { name: 'Annuler' })

    await act(async () => void fireEvent.click(pressed))
    expect(pressed.getAttribute('aria-busy')).toBe('true')
    expect(other).toHaveProperty('disabled', true)
    expect(other.getAttribute('aria-busy')).toBeNull()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()

    await act(async () => answer())
    expect(onClose).toHaveBeenCalledOnce()
  })
})
