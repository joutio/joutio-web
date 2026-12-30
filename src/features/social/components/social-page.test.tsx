import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { SocialPage } from './social-page'

const read = vi.hoisted(() => vi.fn())

vi.mock('@joutio/client/player', async (original) => ({
  ...(await original<typeof import('@joutio/client/player')>()),
  useSocialScreen: (tab: string, filters: { q?: string }) => {
    read(tab, filters)
    const found = filters.q !== 'zzz'
    const player = { playerId: 'p1', pseudonym: 'Marc', premium: false, avatar: null }
    return { data: { pages: [{ following: 2, followers: 2, players: { content: found ? [{ player, presence: 'OFFLINE' }] : [], totalElements: found ? 1 : 0 } }] }, isPending: false, isError: false, hasNextPage: false }
  },
}))
vi.mock('@/features/notifications', () => ({ NotificationBell: () => null }))
vi.mock('@/features/play', () => ({ useChallengePlayer: () => ({ isPending: false, start: vi.fn() }) }))
vi.mock('@/features/shell', () => ({ TabNav: () => null }))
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
  render(<RouterProvider router={router} />)
  return router
}

describe('SocialPage', () => {
  afterEach(cleanup)

  it('searches both lists, and keeps the search from one tab to the other', async () => {
    const router = open('/social')
    fireEvent.click(screen.getByRole('button', { name: 'Chercher un joueur' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'mar' } })
    await waitFor(() => expect(router.state.location.search).toBe('?q=mar'))
    expect(read).toHaveBeenCalledWith('FOLLOWING', { q: 'mar', sort: 'PRESENCE' })
    expect(read).toHaveBeenCalledWith('FOLLOWERS', { q: 'mar', sort: 'PRESENCE' })
    fireEvent.click(screen.getByRole('tab', { name: 'Abonnés' }))
    await waitFor(() => expect(router.state.location.search).toContain('tab=followers'))
    expect(router.state.location.search).toContain('q=mar')
  })

  it('leads from a search without result to the whole app', async () => {
    const router = open('/social?q=zzz')
    expect(screen.getAllByText('Aucun joueur trouvé').length).toBeGreaterThan(0)
    fireEvent.click(screen.getAllByRole('button', { name: 'Chercher « zzz » partout' })[0] as HTMLElement)
    expect(await screen.findByText('Recherche')).toBeTruthy()
    expect(router.state.location.search).toBe('?q=zzz')
    expect(router.state.location.state).toEqual({ from: 'social' })
  })
})
