import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Screen } from './screen'

describe('Screen', () => {
  afterEach(cleanup)

  it('porte le retour seul quand la page n’a pas de titre', () => {
    const back = vi.fn()
    render(
      <Screen back="Connexion" onBack={back}>
        <p>contenu</p>
      </Screen>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Retour, Connexion' }))

    expect(back).toHaveBeenCalledOnce()
    expect(screen.queryByRole('heading')).toBeNull()
  })
})
