import type { TopicAction, WorkshopTopicScreen } from '@joutio/client/workshop'
import { cleanup, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MyTopicPage } from './my-topic-page'

const served = vi.hoisted(() => ({ role: null as WorkshopTopicScreen['role'], actions: [] as TopicAction[] }))
const action = vi.hoisted(() => () => ({ mutateAsync: vi.fn() }))

vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useWorkshopTopicScreen: () => ({
    data: {
      topicId: 't',
      names: { fr: 'Rome' },
      descriptions: {},
      titles: {},
      category: 'HISTORY',
      status: 'PUBLISHED',
      closed: false,
      frozen: false,
      playable: { count: 7, minimum: 7 },
      questions: { count: 7, max: 30 },
      moderationTodo: 0,
      members: [],
      tiers: [],
      ownQuestions: null,
      ...served,
    },
  }),
  useClearTopicBanner: action,
  useClearTopicPictogram: action,
  useDeleteTopic: action,
  useLeaveTopic: action,
  useMarkTopicOfficial: action,
  useReopenTopic: action,
  useUnmarkTopicOfficial: action,
  usePublishTopic: action,
  useUnpublishTopic: action,
  useUpdateTopicBanner: action,
  useUpdateTopicCategory: action,
  useUpdateTopicPictogram: action,
}))
vi.mock('../hooks/use-workshop', () => ({ useWorkshopCommand: () => ({ pending: false }), useCreationQuota: () => undefined }))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

function open(state?: { from: string }) {
  const router = createMemoryRouter([{ path: '/me/topics/:topicId', element: <MyTopicPage /> }], { initialEntries: [{ pathname: '/me/topics/t', state }] })
  render(<RouterProvider router={router} />)
}

describe('MyTopicPage', () => {
  afterEach(cleanup)

  it('lets the staff manage a topic without a role in its team', () => {
    Object.assign(served, { role: null, actions: ['EDIT', 'UNPUBLISH', 'ADD_QUESTION', 'MANAGE_TEAM', 'ADD_MEMBERS', 'MODERATE'] })
    open({ from: 'moderation' })

    expect(screen.getByText('Description')).toBeTruthy()
    expect(screen.getByText('Équipe')).toBeTruthy()
    expect(screen.getByText('Repasser en brouillon')).toBeTruthy()
    expect(screen.queryByText('Quitter le sujet')).toBeNull()
    expect(screen.getByRole('button', { name: 'Retour, Sujets' })).toBeTruthy()
  })

  it('offers the staff actions the server grants', () => {
    Object.assign(served, { role: null, actions: ['MODERATE', 'CLOSE', 'MARK_OFFICIAL'] })
    open()
    expect(screen.getByText('Fermer le sujet')).toBeTruthy()
    expect(screen.getByText('Rendre officiel')).toBeTruthy()
    cleanup()

    Object.assign(served, { role: null, actions: ['MODERATE', 'REOPEN', 'UNMARK_OFFICIAL'] })
    open()
    expect(screen.queryByText('Fermer le sujet')).toBeNull()
    expect(screen.getByText('Rouvrir le sujet')).toBeTruthy()
    expect(screen.getByText('Retirer le badge Officiel')).toBeTruthy()
  })

  it('keeps a writer to their questions, and goes back to their topics', () => {
    Object.assign(served, { role: 'WRITER', actions: ['ADD_QUESTION', 'LEAVE'] })
    open()

    expect(screen.queryByText('Description')).toBeNull()
    expect(screen.queryByText('Repasser en brouillon')).toBeNull()
    expect(screen.queryByText('Staff')).toBeNull()
    expect(screen.getByText('Quitter le sujet')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Retour, Mes sujets' })).toBeTruthy()
  })
})
