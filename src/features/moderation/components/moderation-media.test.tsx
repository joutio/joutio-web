import type { StaffMediaItem } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DialogHost } from '@/shared/dialog-host'
import { ModerationMediaObjectPage } from './moderation-media-object-page'
import { ModerationMediaPage } from './moderation-media-page'

const read = vi.hoisted(() => ({ list: vi.fn(), object: vi.fn(), remove: vi.fn() }))

const image: StaffMediaItem = {
  key: 'uploads/a.webp',
  origin: 'UPLOAD',
  url: 'https://media/uploads/a.webp',
  sizeBytes: 184_000,
  lastModified: '2026-12-24T10:00:00Z',
  shown: 0,
  uploaders: [{ playerId: 'p1', player: { playerId: 'p1', pseudonym: 'Sofia', avatar: null, premium: false, suspended: false } }],
}

vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useStaffMediaScreen: (filters: unknown) => {
    read.list(filters)
    const media = { content: [image], pageNumber: 0, pageSize: 20, totalElements: 1, totalPages: 1, sorts: [], first: true, last: true, empty: false }
    return { data: { pages: [{ media, truncated: false }] }, isPending: false, isError: false, isFetchNextPageError: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn(), refetch: vi.fn() }
  },
  useDeleteStaffMedia: () => read.remove,
  useStaffMediaObjectScreen: (key: string) => {
    read.object(key)
    return { data: image, isError: false }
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
    open('/moderation/media?origin=upload&usage=unused&deleted=1&sort=HEAVIEST')

    expect(read.list).toHaveBeenLastCalledWith({ origin: 'UPLOAD', usage: 'UNUSED', deletedUploader: true, sort: 'HEAVIEST' })
  })

  it('writes a chip in the address', async () => {
    const router = open('/moderation/media')

    fireEvent.click(screen.getByRole('button', { name: 'Nulle part' }))

    await waitFor(() => expect(router.state.location.search).toBe('?usage=unused'))
  })

  it('opens an image by its key, then the file of its uploader', async () => {
    const router = open('/moderation/media')

    fireEvent.click(screen.getByRole('button', { name: /Sofia/ }))
    await waitFor(() => expect(read.object).toHaveBeenCalledWith('uploads/a.webp'))
    expect(screen.getByText('a.webp')).toBeTruthy()

    fireEvent.click(await screen.findByRole('button', { name: /Sofia/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/p1'))
  })

  it('asks a second time before deleting a displayed image, then goes back to the list', async () => {
    read.remove.mockResolvedValueOnce('referenced').mockResolvedValueOnce('deleted')
    const router = open('/moderation/media')
    fireEvent.click(screen.getByRole('button', { name: /Sofia/ }))

    fireEvent.click(await screen.findByRole('button', { name: 'Supprimer' }))
    fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Supprimer' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Supprimer quand même' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/media'))
    expect(read.remove.mock.calls).toEqual([[{ force: false }], [{ force: true }]])
  })
})
