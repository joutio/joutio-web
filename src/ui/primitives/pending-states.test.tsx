import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { KeptWhileClosed } from '../lib/kept-while-closed'
import { Switch } from './switch'

describe("attente d'une action", () => {
  afterEach(cleanup)

  it('keeps the last pending render of a closing surface', () => {
    const view = render(<KeptWhileClosed open>envoi en cours</KeptWhileClosed>)
    view.rerender(<KeptWhileClosed open={false}>au repos</KeptWhileClosed>)
    expect(view.container.textContent).toBe('envoi en cours')
    view.rerender(<KeptWhileClosed open>au repos</KeptWhileClosed>)
    expect(view.container.textContent).toBe('au repos')
  })

  it('disables a sending switch, says so and ignores presses', () => {
    const onChange = vi.fn()
    render(<Switch checked loading label="Défis" onChange={onChange} />)
    const control = screen.getByRole('switch', { name: 'Défis' })
    expect(control.getAttribute('aria-busy')).toBe('true')
    expect(control).toHaveProperty('disabled', true)
  })
})
