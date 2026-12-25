import { fireEvent, render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { MatchmakingMap } from './matchmaking-map'

describe('MatchmakingMap', () => {
  it('montre les initiales, sans icône, pour un joueur sans avatar', () => {
    const { container } = render(<MatchmakingMap pins={[{ name: 'Lucas Martin' }]} />)

    expect(container.textContent).toContain('LM')
    expect(container.querySelector('svg')).toBeNull()
  })

  it('une épingle change de place à la fin de chaque cycle, dans les deux copies à la fois', () => {
    const { container } = render(<MatchmakingMap pins={[{ name: 'Lucas Martin' }]} />)
    const places = () => [...container.querySelectorAll<HTMLElement>('.jo-map-pin')].map((pin) => `${pin.style.left} ${pin.style.top}`)
    const [first, second] = places()
    expect(second).toBe(first)

    // jsdom n'a pas `AnimationEvent` : React écoute alors le nom préfixé.
    fireEvent(container.querySelector('.jo-map-pin')!, new Event('webkitAnimationIteration', { bubbles: true }))

    expect(places()[0]).not.toBe(first)
    expect(places()[1]).toBe(places()[0])
  })
})
