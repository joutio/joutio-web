import type { AdminMediaStats, StaffMediaUsage } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ModerationStoragePage } from './moderation-storage-page'

const stored: AdminMediaStats = {
  buckets: [{ origin: 'UPLOAD', count: 3, bytes: 12_000_000 }],
  assets: { count: 3, bytes: 12_000_000, owners: 2 },
  orphanObjectCount: 2,
  orphanObjectBytes: 2_300_000,
  danglingAssetCount: 0,
  truncated: false,
}
const usage: StaffMediaUsage[] = [
  { playerId: 'p1', player: { playerId: 'p1', pseudonym: 'Sofia', avatar: null, premium: false, suspended: false, guest: false }, images: 2, bytes: 9_400_000 },
  { playerId: 'p2', player: null, images: 1, bytes: 2_600_000 },
]
const read = vi.hoisted(() => ({ stats: {} as unknown }))

vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useStaffMediaStats: () => ({ data: read.stats, isError: false }),
  useStaffMediaUsageScreen: () => ({
    data: { pages: [{ content: usage, pageNumber: 0, pageSize: 20, totalElements: 2, totalPages: 1, sorts: [], first: true, last: true, empty: false }] },
    isPending: false,
    isError: false,
    isFetchNextPageError: false,
    isFetchingNextPage: false,
    hasNextPage: false,
    fetchNextPage: vi.fn(),
    refetch: vi.fn(),
  }),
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

function open() {
  const router = createMemoryRouter(
    [
      { path: '/moderation/storage', element: <ModerationStoragePage /> },
      { path: '/moderation/media', element: <p>Médias</p> },
      { path: '/moderation/players/:userId', element: <p>Dossier</p> },
    ],
    { initialEntries: ['/moderation/storage'] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('Modération › Stockage', () => {
  beforeEach(() => {
    read.stats = stored
  })
  afterEach(cleanup)

  it('opens the file of a player, and leaves a deleted account without action', async () => {
    const router = open()

    expect(screen.queryByText('Totaux incomplets')).toBeNull()
    fireEvent.click(screen.getByText('Compte supprimé'))
    expect(router.state.location.pathname).toBe('/moderation/storage')
    fireEvent.click(screen.getByRole('button', { name: /Sofia/ }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/p1'))
  })

  it('leads to the images to purge', async () => {
    const router = open()

    fireEvent.click(screen.getByRole('button', { name: /À purger/ }))

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/moderation/media'))
  })

  it('says when the storage was not read in full, and hides the purge when nothing waits', () => {
    read.stats = { ...stored, truncated: true, orphanObjectCount: 0 }
    open()

    expect(screen.getByText('Totaux incomplets')).toBeTruthy()
    expect(screen.queryByText('À purger')).toBeNull()
  })
})
