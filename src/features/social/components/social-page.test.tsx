import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SocialPage } from './social-page'

const read = vi.hoisted(() => vi.fn())
const waiting = vi.hoisted(() => ({ received: 0, accepted: 0 }))
const guest = vi.hoisted(() => ({ ask: undefined as undefined | (() => void) }))

vi.mock('@joutio/client/player', async (original) => ({
  ...(await original<typeof import('@joutio/client/player')>()),
  useSocialScreen: (tab: string, filters: { q?: string; enabled?: boolean }) => {
    read(tab, filters)
    const found = filters.q !== 'zzz'
    const player = { playerId: 'p1', pseudonym: 'Marc', premium: false, avatar: null }
    return { data: { pages: [{ following: 2, followers: 2, players: { content: found ? [{ player, presence: 'OFFLINE' }] : [], totalElements: found ? 1 : 0 } }] }, isPending: false, isError: false, hasNextPage: false }
  },
}))
vi.mock('@/features/notifications', () => ({ NotificationBell: () => null }))
vi.mock('@/features/play', () => ({ useChallengePlayer: () => ({ isPending: false, start: vi.fn() }), useCreatePrivateRoom: () => ({ isPending: false, start: vi.fn() }) }))
vi.mock('@joutio/client/home', async (original) => ({ ...(await original<typeof import('@joutio/client/home')>()), useShellScreen: () => ({ data: undefined }) }))
vi.mock('@/features/challenges', () => ({
  ChallengesTab: () => <p>Mes défis</p>,
  RoomsTab: () => <p>Mes salons</p>,
  useChallengeList: () => {
    const challengeRooms = Array.from({ length: waiting.accepted })
    const counts = { received: waiting.received, sent: 0, rooms: waiting.accepted }
    return { screen: { isPending: false, isError: false, data: { pages: [{ counts, challengeRooms }] } }, counts, challengeRooms, sharedRooms: [] }
  },
}))
vi.mock('@/features/me', () => ({ useGuest: () => guest.ask }))
vi.mock('@/features/shell', () => ({ GuestTab: () => <p>Joue avec tes amis</p>, TabNav: () => null }))
vi.mock('@/features/topics', () => ({ TopicPickerSheet: () => null }))
vi.mock('@/shared/avatar', () => ({ usePlayerAvatar: () => undefined }))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('IntersectionObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/social', element: <SocialPage /> },
      { path: '/search', element: <p>Recherche</p> },
    ],
    { initialEntries: [path] },
  )
  const view = render(<RouterProvider router={router} />)
  return { router, rerender: () => view.rerender(<RouterProvider router={router} />) }
}

describe('SocialPage', () => {
  afterEach(cleanup)

  it('opens where something waits, then stays there', () => {
    waiting.received = 1
    waiting.accepted = 1
    const { rerender } = open('/social')
    expect(screen.getByRole('tab', { name: /Défis/ }).getAttribute('aria-selected')).toBe('true')
    waiting.received = 0
    rerender()
    expect(screen.getByRole('tab', { name: /Défis/ }).getAttribute('aria-selected')).toBe('true')
    cleanup()
    open('/social')
    expect(screen.getByRole('tab', { name: /Salons/ }).getAttribute('aria-selected')).toBe('true')
    cleanup()
    waiting.accepted = 0
    open('/social')
    expect(screen.getByRole('tab', { name: 'Joueurs' }).getAttribute('aria-selected')).toBe('true')
  })

  it('opens the tab of the address, whatever waits', () => {
    open('/social?tab=rooms')
    expect(screen.getByRole('tab', { name: 'Salons' }).getAttribute('aria-selected')).toBe('true')
    expect(screen.queryByRole('button', { name: 'Chercher un joueur' })).toBeNull()
  })

  it('searches the players, and keeps the search from one list to the other', async () => {
    const { router } = open('/social')
    fireEvent.click(screen.getByRole('button', { name: 'Chercher un joueur' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'mar' } })
    await waitFor(() => expect(router.state.location.search).toBe('?q=mar'))
    expect(read).toHaveBeenLastCalledWith('ALL', { q: 'mar', sort: 'PRESENCE', enabled: true })
    fireEvent.click(screen.getByRole('button', { name: 'Abonnés' }))
    await waitFor(() => expect(router.state.location.search).toContain('list=followers'))
    expect(router.state.location.search).toContain('q=mar')
    expect(read).toHaveBeenLastCalledWith('FOLLOWERS', { q: 'mar', sort: 'PRESENCE', enabled: true })
  })

  it('leads from a search without result to the whole app', async () => {
    const { router } = open('/social?q=zzz')
    expect(screen.getAllByText('Aucun joueur trouvé').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Chercher « zzz » partout' })[0] as HTMLElement)
    expect(await screen.findByText('Recherche')).toBeTruthy()
    expect(router.state.location.search).toBe('?q=zzz')
    expect(router.state.location.state).toEqual({ from: 'social' })
  })

  it('reads nothing for a guest, and says what an account would bring', () => {
    guest.ask = vi.fn()
    read.mockClear()
    open('/social')
    guest.ask = undefined
    expect(screen.getByText('Joue avec tes amis')).toBeTruthy()
    expect(read).not.toHaveBeenCalled()
  })
})
