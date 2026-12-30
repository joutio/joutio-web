import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { HistoryPage } from './history-page'

const read = vi.hoisted(() => ({ list: vi.fn(), total: 1 }))

vi.mock('@/features/shell', () => ({ TabNav: () => null }))
vi.mock('./game-groups', () => ({ GameGroups: () => null }))
vi.mock('@/shared/match', () => ({ finishedMatches: (games: unknown[]) => games }))
vi.mock('@joutio/client/player', async (original) => ({
  ...(await original<typeof import('@joutio/client/player')>()),
  useHistoryScreen: (filters: { q?: string }) => {
    read.list(filters)
    const total = filters.q === 'zzz' ? 0 : read.total
    const matches = { content: total ? [{ gameId: 'g1' }] : [], pageNumber: 0, pageSize: 20, totalElements: total, totalPages: 1, sorts: [], first: true, last: true, empty: !total }
    return { data: { pages: [{ matches, opponent: null, topic: null }] }, isSuccess: true, isPending: false, isPlaceholderData: false, isError: false, isFetchNextPageError: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn(), refetch: vi.fn() }
  },
}))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('IntersectionObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

const open = (address = '/me/games') =>
  render(
    <MemoryRouter initialEntries={[address]}>
      <HistoryPage />
    </MemoryRouter>,
  )

describe('Toutes les parties', () => {
  beforeEach(() => {
    read.total = 1
  })
  afterEach(cleanup)

  it('searches on the server, and starts over from a search without result', async () => {
    open()

    fireEvent.click(screen.getByRole('button', { name: 'Chercher une partie' }))
    fireEvent.change(screen.getByPlaceholderText('Sujet ou adversaire'), { target: { value: 'zzz' } })

    expect(await screen.findByText('Aucune partie trouvée')).toBeTruthy()
    expect(read.list).toHaveBeenLastCalledWith({ q: 'zzz', sort: 'RECENT', topicId: undefined, opponentId: undefined })
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))

    await waitFor(() => expect(screen.queryByText('Aucune partie trouvée')).toBeNull())
  })

  it('keeps the topic it was opened from while searching an opponent', () => {
    open('/me/games?topicId=t1&q=bob')

    expect(read.list).toHaveBeenLastCalledWith({ q: 'bob', sort: 'RECENT', topicId: 't1', opponentId: undefined })
    expect(screen.getByPlaceholderText('Adversaire')).toBeTruthy()
  })

  it('offers no search to a player without any game', () => {
    read.total = 0
    open()

    expect(screen.queryByRole('button', { name: 'Chercher une partie' })).toBeNull()
  })
})
