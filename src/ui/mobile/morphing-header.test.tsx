import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { headerEdge, MorphingHeader } from './morphing-header'
import { Screen } from './screen'

describe('MorphingHeader', () => {
  it('réserve la place du grand titre dans le contenu qui défile, avec un seul titre', () => {
    const view = render(
      <Screen header={<MorphingHeader title="Sujets" />}>
        <p>contenu</p>
      </Screen>,
    )
    expect(view.getAllByRole('heading', { name: 'Sujets' })).toHaveLength(1)
    expect(view.container.querySelector('main')?.dataset.joMorph).toBe('52')
  })

  it('tient le titre replié tant qu’un champ a le focus', () => {
    const view = render(
      <Screen header={<MorphingHeader title="Nom du sujet" subtitle="Histoire" />}>
        <input aria-label="nom" />
      </Screen>,
    )
    const main = view.container.querySelector('main')
    expect(main?.dataset.joMorph).toBe('72')
    fireEvent.focusIn(view.getByRole('textbox'))
    expect(main?.dataset.joMorph).toBe('0')
    expect(view.container.querySelector('header')?.hasAttribute('data-collapsed')).toBe(true)
  })

  it('ne montre le filet qu’une fois le titre replié', () => {
    const main = document.createElement('main')
    main.dataset.joMorph = '52'
    main.scrollTop = 20
    expect(headerEdge(main)).toBe(0)
    main.scrollTop = 52
    expect(headerEdge(main)).toBe(1)
  })
})
