import type { ModerationTopicItem } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModerationTopicsPage } from './moderation-topics-page'
import { StaffRoute } from './staff-route'

const session = vi.hoisted(() => ({ staff: true }))
const read = vi.hoisted(() => vi.fn())
const rome: ModerationTopicItem = {
  topic: { topicId: 't1', name: 'Rome', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true },
  status: 'PUBLISHED',
  closed: false,
  approvedQuestions: 52,
  creatorPseudonym: null,
}

vi.mock('@joutio/client/account', () => ({ useSessionScreen: () => ({ data: session }) }))
vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useModerationTopicsScreen: (filters: unknown) => {
    read(filters)
    return { data: { pages: [{ content: [rome], totalElements: 1 }] }, isPending: false, isError: false, hasNextPage: false }
  },
}))

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <p>Accueil</p> },
      { path: '/me/topics/:topicId', element: <p>Mon sujet</p> },
      { element: <StaffRoute />, children: [{ path: '/moderation/topics', element: <ModerationTopicsPage /> }] },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('ModerationTopicsPage', () => {
  afterEach(() => {
    cleanup()
    session.staff = true
  })

  it('opens on the official topics, and a filter asks for its own', () => {
    const router = open('/moderation/topics')
    expect(read).toHaveBeenLastCalledWith({ q: undefined, categories: [], sort: 'UPDATED', official: true })
    expect(screen.getByText('1 sujet')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Brouillons' }))
    expect(read).toHaveBeenLastCalledWith({ q: undefined, categories: [], sort: 'UPDATED', status: 'DRAFT' })
    expect(router.state.location.search).toBe('?filter=drafts')
  })

  it('finds its universes and sort back from the address', () => {
    open('/moderation/topics?categories=HISTORY,NOPE&sort=POPULAR')
    expect(read).toHaveBeenLastCalledWith({ q: undefined, categories: ['HISTORY'], sort: 'POPULAR', official: true })
  })

  it('opens the topic of a row', async () => {
    open('/moderation/topics')
    fireEvent.click(screen.getByRole('button', { name: /Rome.*Publié · 52 questions/ }))
    expect(await screen.findByText('Mon sujet')).toBeTruthy()
  })

  it('sends an ordinary player back home', async () => {
    session.staff = false
    open('/moderation/topics')
    expect(await screen.findByText('Accueil')).toBeTruthy()
  })
})
