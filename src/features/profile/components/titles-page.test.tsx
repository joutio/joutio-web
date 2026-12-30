import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TitlesPage } from './titles-page'

const read = vi.hoisted(() => ({ list: vi.fn(), total: 1 }))

vi.mock('@/features/shell', () => ({ TabNav: () => null }))
vi.mock('@/features/topic', () => ({ useWearTitle: () => ({ mutate: vi.fn(), isPending: false, takingOff: false, wearing: null }) }))
vi.mock('@joutio/client/player', async (original) => ({
  ...(await original<typeof import('@joutio/client/player')>()),
  useTitlesScreen: (filters: { q?: string }) => {
    read.list(filters)
    const total = filters.q === 'zzz' ? 0 : read.total
    const title = { topic: null, topicId: 't1', tier: 'FER', title: 'Gardien des rois', unlockedAt: '2026-12-24T10:00:00Z' }
    const titles = { content: total ? [title] : [], pageNumber: 0, pageSize: 20, totalElements: total, totalPages: 1, sorts: [], first: true, last: true, empty: !total }
    return { data: { pages: [{ equipped: null, titles }] }, isSuccess: true, isPending: false, isPlaceholderData: false, isError: false, isFetchNextPageError: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn(), refetch: vi.fn() }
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

const open = () =>
  render(
    <MemoryRouter>
      <TitlesPage />
    </MemoryRouter>,
  )

describe('Tous les titres', () => {
  beforeEach(() => {
    read.total = 1
  })
  afterEach(cleanup)

  it('searches on the server, and starts over from a search without result', async () => {
    open()

    fireEvent.click(screen.getByRole('button', { name: 'Chercher un titre' }))
    fireEvent.change(screen.getByPlaceholderText('Titre ou sujet'), { target: { value: 'zzz' } })

    expect(await screen.findByText('Aucun titre trouvé')).toBeTruthy()
    expect(read.list).toHaveBeenLastCalledWith({ q: 'zzz', tier: undefined, sort: 'RECENT' })
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))

    await waitFor(() => expect(read.list).toHaveBeenLastCalledWith({ tier: undefined, sort: 'RECENT' }))
    expect(screen.queryByText('Aucun titre trouvé')).toBeNull()
  })

  it('offers no search to a player without any title', () => {
    read.total = 0
    open()

    expect(screen.queryByRole('button', { name: 'Chercher un titre' })).toBeNull()
  })
})
