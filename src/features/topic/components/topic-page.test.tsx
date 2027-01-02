import type { TopicAction } from '@joutio/client/workshop'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TopicPage } from './topic-page'

const served = vi.hoisted(() => ({ actions: [] as TopicAction[], ask: undefined as undefined | ((reason: string) => void) }))

vi.mock('@joutio/client/topics', async (original) => ({
  ...(await original<typeof import('@joutio/client/topics')>()),
  useTopicScreen: () => ({
    data: { following: false, name: 'Rome', category: 'HISTORY', mastery: { tier: 'FER' }, followers: 0, questions: 7, playedQuestions: 0, recentGames: [], leaderboard: [], titles: [], me: null, ...served },
  }),
}))
vi.mock('../hooks/use-topic', () => ({ useFollowTopic: () => ({ isPending: false, mutate: vi.fn() }) }))
vi.mock('./topic-tabs', () => ({ BoardTab: () => null, GamesTab: () => null, ProgressTab: () => null }))
vi.mock('@/features/me', () => ({ useGuest: () => served.ask }))
vi.mock('@/features/play', () => ({ DuelSheet: () => null }))
vi.mock('@/features/shell', () => ({ TabNav: () => null }))
vi.mock('@/features/share', () => ({ useShare: () => vi.fn() }))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

function open() {
  const router = createMemoryRouter(
    [
      { path: '/topics/:topicId', element: <TopicPage /> },
      { path: '/me/topics/:topicId', element: <p>Mon sujet</p> },
    ],
    { initialEntries: ['/topics/t'] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('TopicPage', () => {
  afterEach(() => {
    cleanup()
    served.ask = undefined
  })

  it('opens the workshop for whoever can act on the topic', async () => {
    served.actions = ['ADD_QUESTION']
    const router = open()
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le sujet' }))
    expect(await screen.findByText('Mon sujet')).toBeTruthy()
    expect(router.state.location).toMatchObject({ pathname: '/me/topics/t', state: { from: 'topic' } })
  })

  it('offers nothing to any other player', () => {
    served.actions = []
    open()
    expect(screen.queryByRole('button', { name: 'Modifier le sujet' })).toBeNull()
  })

  it('lets a guest train, and asks for an account to follow', () => {
    served.ask = vi.fn()
    open()
    expect(screen.getByRole('button', { name: "S'entraîner" })).toBeTruthy()
    expect(screen.queryByRole('tablist')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Suivre' }))
    expect(served.ask).toHaveBeenCalledWith('follow')
  })
})
