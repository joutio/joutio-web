import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Screen } from './screen'

describe('Screen', () => {
  afterEach(cleanup)

  it('ne montre le flou qu’une fois le contenu passé sous la barre, après le grand titre', () => {
    const view = render(
      <Screen title="Sujets">
        <p>contenu</p>
      </Screen>,
    )
    const main = view.container.querySelector('main')!
    const blur = view.container.querySelector<HTMLElement>('.jo-progressive-blur')!
    const reveal = () => blur.style.getPropertyValue('--jo-blur-reveal')
    expect(reveal()).toBe('0.000')

    main.scrollTop = 52
    fireEvent.scroll(main)
    expect(reveal()).toBe('0.000')

    main.scrollTop = 76
    fireEvent.scroll(main)
    expect(reveal()).toBe('1.000')
  })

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
