import type { StaffMediaItem } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DialogHost } from '@/shared/dialog-host'
import { ModerationMediaObjectPage } from './moderation-media-object-page'
import { ModerationMediaPage } from './moderation-media-page'

const kept = vi.hoisted(() => ({ only: false }))
const read = vi.hoisted(() => ({ list: vi.fn(), object: vi.fn(), remove: vi.fn(), purge: vi.fn(), purgeable: 0 }))

const image: StaffMediaItem = {
  key: 'uploads/a.webp',
  origin: 'UPLOAD',
  url: 'https://media/uploads/a.webp',
  sizeBytes: 184_000,
  lastModified: '2026-12-24T10:00:00Z',
  traces: [],
  places: [{ use: 'QUESTION', player: null, topic: { topicId: 't1', name: 'Karnak', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: false } }],
  uploaders: [{ playerId: 'p1', player: { playerId: 'p1', pseudonym: 'Sofia', avatar: null, premium: false, suspended: false, guest: false } }],
}

vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useStaffMediaScreen: (filters: unknown) => {
    read.list(filters)
    const media = { content: [image], pageNumber: 0, pageSize: 20, totalElements: 1, totalPages: 1, sorts: [], first: true, last: true, empty: false }
    return { data: { pages: [{ media, truncated: false }] }, isPending: false, isError: false, isFetchNextPageError: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn(), refetch: vi.fn() }
  },
  useDeleteStaffMedia: () => read.remove,
  useStaffMediaStats: () => ({ data: { orphanObjectCount: read.purgeable, danglingAssetCount: 0 } }),
  usePurgeStaffMedia: () => ({ mutate: read.purge, isPending: false }),
  useStaffMediaObjectScreen: (key: string) => {
    read.object(key)
    return { data: kept.only ? { ...image, places: [], traces: ['REPORT'] } : image, isError: false }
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

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/moderation/media', element: <ModerationMediaPage /> },
      { path: '/moderation/media/object', element: <ModerationMediaObjectPage /> },
      { path: '/moderation/players/:userId', element: <p>Dossier</p> },
      { path: '/me/topics/:topicId', element: <p>Mon sujet</p> },
    ],
    { initialEntries: [path] },
  )
  render(
    <>
      <RouterProvider router={router} />
      <DialogHost />
    </>,
  )
  return router
}

describe('Modération › Médias', () => {
  beforeEach(() => {
    read.list.mockClear()
    read.object.mockClear()
  })
  afterEach(cleanup)

  it('asks the server for the filters and the sort held in the address', () => {
    open('/moderation/media?use=question&use=unused&source=upload&sort=HEAVIEST')

    expect(read.list).toHaveBeenLastCalledWith({ origin: 'UPLOAD', uses: ['QUESTION'], unused: true, sort: 'HEAVIEST', size: 20 })
  })

  it('adds up the uses in the address', async () => {
    const router = open('/moderation/media')

    fireEvent.click(screen.getByRole('button', { name: /^Trier et filtrer : / }))
    fireEvent.click(screen.getByRole('button', { name: 'Pictogrammes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Non utilisées' }))

    await waitFor(() => expect(router.state.location.search).toBe('?use=pictogram&use=unused'))
  })

  it('purges only once confirmed, and hides the bar when nothing is left to purge', () => {
    open('/moderation/media')
    expect(screen.queryByRole('button', { name: /^Purger/ })).toBeNull()
    cleanup()

    read.purgeable = 6
    open('/moderation/media')
    fireEvent.click(screen.getByRole('button', { name: 'Purger 6 images' }))
    expect(read.purge).not.toHaveBeenCalled()
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Purger' }))
    expect(read.purge).toHaveBeenCalledOnce()
    read.purgeable = 0
  })

  it('opens an image by its key, then the file of its uploader', async () => {
    const router = open('/moderation/media')

    fireEvent.click(screen.getByRole('button', { name: /^Question/ }))
    await waitFor(() => expect(read.object).toHaveBeenCalledWith('uploads/a.webp'))
    expect(screen.getByText('a.webp')).toBeTruthy()

    fireEvent.click(await screen.findByRole('button', { name: /Sofia/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/p1'))
  })

  it('opens the topic where the image is used', async () => {
    const router = open('/moderation/media/object?key=uploads%2Fa.webp')

    fireEvent.click(screen.getByRole('button', { name: /Karnak/ }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/me/topics/t1'))
  })

  it('tells what keeps an image nobody shows any more, and what its deletion breaks', () => {
    kept.only = true
    open('/moderation/media/object?key=uploads%2Fa.webp')
    expect(screen.getByText('Signalements')).toBeTruthy()
    expect(screen.queryByText('Non utilisée')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer' }))
    expect(screen.getByText(/disparaîtra des signalements/)).toBeTruthy()
    kept.only = false
  })

  it('warns at once that the image is used, then goes back to the list', async () => {
    read.remove.mockResolvedValueOnce('deleted')
    const router = open('/moderation/media')
    fireEvent.click(screen.getByRole('button', { name: /^Question/ }))

    fireEvent.click(await screen.findByRole('button', { name: 'Supprimer' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Supprimer quand même' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/media'))
    expect(read.remove.mock.calls).toEqual([[{ force: true }]])
  })
})
