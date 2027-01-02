import type { StaffTopicItem } from '@joutio/client/topics'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TopicsPage } from './topics-page'

const session = vi.hoisted(() => ({ staff: true }))
const read = vi.hoisted(() => ({ staff: vi.fn(), player: vi.fn() }))
const served = vi.hoisted(() => ({ empty: false }))
const topic = (topicId: string, name: string) => ({ topicId, name, category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true }) as const
const every: StaffTopicItem[] = [
  { topic: topic('t1', 'Rome'), status: 'PUBLISHED', closed: false, todo: 3, notices: 0 },
  { topic: topic('t2', 'Sparte'), status: 'DRAFT', closed: true, todo: 0, notices: 0 },
]
const answer = (content: unknown[]) => ({ data: { pages: [{ universes: [{ category: 'HISTORY', count: 2 }], topics: { content, totalElements: content.length } }] }, isPending: false, isError: false, isSuccess: true, hasNextPage: false })

vi.mock('@joutio/client/account', () => ({ useSessionScreen: () => ({ data: session }) }))
vi.mock('@joutio/client/topics', async (original) => ({
  ...(await original<typeof import('@joutio/client/topics')>()),
  useStaffTopicsScreen: (filters: unknown, options: unknown) => {
    read.staff(filters, options)
    return answer(served.empty ? [] : every)
  },
  useTopicsScreen: (filters: unknown, options: unknown) => {
    read.player(filters, options)
    return answer([topic('t1', 'Rome')])
  },
}))
vi.mock('@/features/notifications', () => ({ NotificationBell: () => null }))
vi.mock('@/features/shell', () => ({ TabNav: () => null }))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

function open(path = '/topics') {
  const router = createMemoryRouter(
    [
      { path: '/topics', element: <TopicsPage /> },
      { path: '/topics/:topicId', element: <p>Fiche</p> },
      { path: '/me/topics/:topicId', element: <p>Mon sujet</p> },
      { path: '/search', element: <p>Recherche</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

const lastStaffRead = () => read.staff.mock.lastCall?.[0] as Record<string, unknown>

describe('TopicsPage', () => {
  afterEach(() => {
    cleanup()
    session.staff = true
    served.empty = false
  })

  it('starts the staff on the catalog of the players, then adds up its filters', () => {
    const router = open()
    expect(lastStaffRead()).toMatchObject({ categories: [], sort: 'MOST_PLAYED', scope: 'ALL', status: 'PUBLISHED' })
    expect(lastStaffRead()).not.toHaveProperty('todo')
    expect(read.player.mock.lastCall?.[1]).toEqual({ enabled: false })

    fireEvent.click(screen.getByRole('button', { name: /^Trier et filtrer : / }))
    fireEvent.click(screen.getByRole('switch', { name: 'À traiter' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Officiels' }))
    expect(lastStaffRead()).toMatchObject({ todo: true, official: true, status: 'PUBLISHED' })
    expect(router.state.location.search).toBe('?todo=1&official=1')
    fireEvent.click(screen.getByRole('radio', { name: 'Fermés' }))
    expect(lastStaffRead()).toMatchObject({ todo: true, official: true, closed: true })
  })

  it('finds the filters of the staff back from the address', () => {
    open('/topics?todo=1&state=drafts')
    expect(lastStaffRead()).toMatchObject({ todo: true, status: 'DRAFT', closed: false })
  })

  it('opens the page of a published topic, and the workshop of the others', async () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Rome, 3 à traiter' }))
    expect(await screen.findByText('Fiche')).toBeTruthy()
    cleanup()

    const router = open()
    fireEvent.click(screen.getByRole('button', { name: 'Sparte' }))
    expect(await screen.findByText('Mon sujet')).toBeTruthy()
    expect(router.state.location.state).toEqual({ from: 'topics' })
  })

  it('carries the search of the screen to the whole app', async () => {
    session.staff = false
    const router = open()
    fireEvent.click(screen.getByRole('button', { name: 'Chercher un sujet' }))
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'rome' } })
    // La recherche posée s'écrit d'abord dans l'adresse de l'écran.
    await waitFor(() => expect(router.state.location.search).toBe('?q=rome'))
    fireEvent.click(await screen.findByRole('button', { name: 'Chercher « rome » partout' }))
    expect(await screen.findByText('Recherche')).toBeTruthy()
    expect(router.state.location.search).toBe('?q=rome')
    expect(router.state.location.state).toEqual({ from: 'topics' })
  })

  it('keeps the search in the address, next to the filters, and finds it back', async () => {
    const router = open('/topics?q=rome&todo=1')
    const field = screen.getByRole<HTMLInputElement>('searchbox')
    expect(field.value).toBe('rome')
    fireEvent.change(field, { target: { value: 'jazz' } })
    await waitFor(() => expect(router.state.location.search).toBe('?q=jazz&todo=1'))
    fireEvent.click(screen.getByRole('button', { name: 'Fermer la recherche' }))
    await waitFor(() => expect(router.state.location.search).toBe('?todo=1'))
  })

  it('stays open, even empty, while the filters are open', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Chercher un sujet' }))
    const bar = screen.getByRole('search')
    fireEvent.click(within(bar).getByRole('button', { name: /Trier et filtrer/ }), { detail: 1 })
    expect(document.activeElement).not.toBe(screen.getByRole('searchbox', { hidden: true }))
    expect(bar.dataset.open).toBe('true')
  })

  it('puts the keyboard away on Enter and stays open, even empty', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Chercher un sujet' }))
    const field = screen.getByRole('searchbox')
    act(() => field.focus())
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(document.activeElement).not.toBe(field)
    expect(screen.getByRole('search').dataset.open).toBe('true')
  })

  it('closes an empty search left for something else', () => {
    open()
    fireEvent.click(screen.getByRole('button', { name: 'Chercher un sujet' }))
    const bar = screen.getByRole('search')
    const field = screen.getByRole('searchbox')
    act(() => field.focus())
    act(() => field.blur())
    expect(bar.dataset.open).toBeUndefined()
  })

  it('says when nothing awaits', () => {
    served.empty = true
    open('/topics?todo=1')
    expect(screen.getByText('Rien à traiter')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser' }))
    expect(screen.getByText('Aucun sujet trouvé')).toBeTruthy()
  })

  it('shows a player none of it, even from the address', () => {
    session.staff = false
    open('/topics?todo=1')
    expect(read.staff.mock.lastCall?.[1]).toEqual({ enabled: false })
    expect(read.player.mock.lastCall?.[0]).not.toHaveProperty('todo')
    expect(screen.getByRole('button', { name: 'Rome' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Trier et filtrer : / }))
    expect(screen.queryByText('Staff')).toBeNull()
  })
})
