import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { EloSummary } from '../molecules/elo-summary'
import { MasteryRing } from '../atoms/mastery-ring'
import { PageDots } from '../atoms/page-dots'
import { ResultProgress } from './result-progress'

const gold = { rank: 'Or', at: 800 }

describe('progression du résultat', () => {
  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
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

  it('keeps rank and mastery on two pages, whatever the height', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
    vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
    vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(900)
    render(<ResultProgress rank={{ elo: 856, delta: 14, rank: 'Or', floor: 800 }} mastery={{ tier: 'Or', gained: 130, remaining: 0 }} />)
    const rankPage = screen.getAllByText('Rang · Or').map((title) => title.closest('section')).find(Boolean)
    const masteryPage = screen.getByText('Maîtrise · Or').closest('section')
    expect(rankPage?.getAttribute('aria-hidden')).toBe('false')
    expect(masteryPage?.getAttribute('aria-hidden')).toBe('true')
    expect(screen.getByRole('img', { name: '1 sur 2' })).toBeTruthy()
  })

  it('stretches the dot under the finger', () => {
    render(<PageDots count={2} index={0} position={0.5} />)
    const dots = [...screen.getByRole('img', { name: '1 sur 2' }).children] as HTMLElement[]
    expect(dots.map((dot) => dot.style.width)).toEqual(['13px', '13px'])
  })
})
