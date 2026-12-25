import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { botTier } from '@/shared/tier'
import { DuelHeader } from './duel-header'

const frames = (container: HTMLElement) => [...container.querySelectorAll('img')].map((image) => image.getAttribute('src'))

describe('cadre du robot', () => {
  it('suit la difficulté', () => {
    expect([botTier('EASY'), botTier('NORMAL'), botTier('HARD')]).toEqual(['FER', 'OR', 'DIAMANT'])
  })

  it('laisse au joueur son cadre face au robot', () => {
    const { container } = render(<DuelHeader me={{ name: 'Léa', score: 0, tier: 'BRONZE' }} opponent={{ name: 'Robot', score: 0, tier: botTier('NORMAL') }} seconds={10} />)
    expect(frames(container)).toEqual(['/brand/frame/frame-bronze.svg', '/brand/frame/frame-or.svg'])
  })
})
