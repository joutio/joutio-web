import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EloSummary } from './elo-summary'
import { MasteryRing } from '../atoms/mastery-ring'
import { PageDots } from '../atoms/page-dots'

const gold = { rank: 'Or', at: 800 }

describe('progression du résultat', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  it('says what is left before the next rank', () => {
    const view = render(<EloSummary elo={756} delta={14} rank="Argent" floor={600} next={gold} />)
    expect(view.container.textContent).toContain('Rang · Argent')
    expect(view.container.textContent).toContain('Encore 44 Elo pour le rang Or')
  })

  it('says the player dropped back a rank', () => {
    const view = render(<EloSummary elo={792} delta={-16} rank="Argent" floor={600} next={gold} />)
    expect(screen.getByText('Tu repasses au rang Argent.')).toBeTruthy()
    expect(view.container.textContent).toContain('8 Elo pour retrouver Or')
  })

  it('shows no gauge at the highest rank', () => {
    const view = render(<EloSummary elo={2410} delta={0} rank="Diamant" floor={2200} />)
    expect(view.container.textContent).not.toContain('Encore')
  })

  it('titles the mastery ring with the tier and reads it in full', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    render(<MasteryRing tier="Or" next="Platine" gained={130} remaining={166} />)
    expect(screen.getByText('Maîtrise · Or')).toBeTruthy()
    expect(screen.getByRole('img', { name: "Maîtrise Or, 130 points d'expérience gagnés, encore 166 pour Platine" })).toBeTruthy()
  })

  it('stretches the dot under the finger', () => {
    render(<PageDots count={2} index={0} position={0.5} />)
    const dots = [...screen.getByRole('img', { name: '1 sur 2' }).children] as HTMLElement[]
    expect(dots.map((dot) => dot.style.width)).toEqual(['13px', '13px'])
  })
})
