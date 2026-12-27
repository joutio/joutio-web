import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { SheetDeferred } from './mobile-sheet'

describe('SheetDeferred', () => {
  const original = Element.prototype.getAnimations
  afterEach(() => {
    Element.prototype.getAnimations = original
  })

  it('ne monte le contenu qu’une fois la feuille arrivée', async () => {
    let arrive = () => {}
    const finished = new Promise<void>((resolve) => (arrive = resolve))
    Element.prototype.getAnimations = () => [{ finished } as unknown as Animation]
    render(
      <div data-vaul-drawer>
        <SheetDeferred fallback="squelette">
          <span>contenu</span>
        </SheetDeferred>
      </div>,
    )
    await act(async () => {})
    expect(screen.queryByText('contenu')).toBeNull()
    await act(async () => arrive())
    expect(screen.getByText('contenu')).toBeTruthy()
  })
})
