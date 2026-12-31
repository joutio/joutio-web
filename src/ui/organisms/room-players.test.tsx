import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RoomPlayers } from './room-players'

const me = { name: 'Ada' }
const spark = (container: HTMLElement) => container.querySelector('.jo-room-green')!

/** Sans `AnimationEvent`, jsdom fait écouter à React le nom préfixé. */
const endAnimation = (element: Element, animationName: string) =>
  fireEvent(element, Object.assign(new Event('webkitAnimationEnd', { bubbles: true }), { animationName }))

afterEach(cleanup)

describe('RoomPlayers', () => {
  it("dit les joueurs prêts une fois l'arrivée jouée, la place libre retirée", () => {
    const onReady = vi.fn()
    const { container, rerender } = render(<RoomPlayers me={me} onReady={onReady} />)
    rerender(<RoomPlayers me={me} opponent={{ name: 'Lin' }} onReady={onReady} />)
    expect(onReady).not.toHaveBeenCalled()
    expect(container.querySelector('.jo-seat-in')).not.toBeNull()
    endAnimation(spark(container), 'jo-bubble')
    expect(onReady).toHaveBeenCalledOnce()
    expect(screen.queryByText('Le duel démarre à deux')).toBeNull()
  })

  it('ne joue rien quand les deux joueurs étaient déjà là', () => {
    const { container } = render(<RoomPlayers me={me} opponent={{ name: 'Lin' }} />)
    expect(container.querySelector('.jo-seat-in, .jo-room-spark')).toBeNull()
  })

  it("distingue l'adversaire parti de celui qui n'est jamais venu", () => {
    const { rerender } = render(<RoomPlayers me={me} opponent={{ name: 'Lin', away: true }} />)
    expect(screen.getByText('Pas encore là')).toBeTruthy()
    rerender(<RoomPlayers me={me} opponent={{ name: 'Lin' }} />)
    rerender(<RoomPlayers me={me} opponent={{ name: 'Lin', away: true }} />)
    expect(screen.getByText('A quitté le salon')).toBeTruthy()
  })

  it('montre le joueur qui libère sa place jusqu’à la fin de sa sortie', () => {
    const { container, rerender } = render(<RoomPlayers me={me} opponent={{ name: 'Lin' }} />)
    rerender(<RoomPlayers me={me} />)
    expect(screen.getAllByText('Lin')).not.toHaveLength(0)
    endAnimation(container.querySelector('.jo-seat-leave')!, 'jo-seat-leave')
    expect(screen.queryByText('Lin')).toBeNull()
    expect(screen.getByText('Le duel démarre à deux')).toBeTruthy()
  })
})
