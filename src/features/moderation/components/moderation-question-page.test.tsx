import type { StaffQuestionItem, StaffQuestionScreen } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDialogStore } from '@/shared/dialog'
import { ModerationQuestionPage } from './moderation-question-page'
import { ModerationQuestionsPage } from './moderation-questions-page'

const read = vi.hoisted(() => vi.fn())
const served = vi.hoisted(() => ({ dossier: {} as Partial<StaffQuestionScreen> }))
const send = vi.hoisted(() => ({ close: vi.fn(), archive: vi.fn(), reinstate: vi.fn() }))

const topic = { topicId: 't1', name: 'Rome', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true } as const
const item = (questionId: string, text: string): StaffQuestionItem => ({ questionId, text, topic, status: 'SUSPENDED', openReports: 1, reports: 2 })
const dossier = (questionId: string): StaffQuestionScreen => ({
  topic,
  queue: ['q1'],
  question: { questionId, text: `Énoncé ${questionId}`, answers: { A: 'a', B: 'b', C: 'c', D: 'd' }, imageUrl: null, imageAlt: null },
  correctAnswer: 'A',
  status: 'SUSPENDED',
  actions: ['EDIT', 'REINSTATE', 'ARCHIVE', 'DELETE'],
  reported: null,
  reports: [
    { reportId: 'r1', reporter: { playerId: 'p1', pseudonym: 'Sofia', avatar: null, premium: false, suspended: false }, reasons: ['ANSWERS'], comment: 'faux', language: 'fr', createdAt: '2026-12-01T10:00:00Z', status: 'OPEN' },
    { reportId: 'r2', reporter: null, reasons: ['IMAGE'], comment: null, language: 'fr', createdAt: '2026-11-01T10:00:00Z', status: 'DISMISSED' },
  ],
  reasons: [{ reason: 'ANSWERS', count: 1 }],
  history: null,
  ...served.dossier,
})

vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useModerationQuestionsScreen: (filters: unknown) => {
    read(filters)
    return { data: { pages: [{ content: [item('q1', 'Première'), item('q2', 'Deuxième')], pageNumber: 0, pageSize: 20, totalElements: 2 }] }, isPending: false, isError: false, hasNextPage: false }
  },
  useModerationQuestionScreen: (questionId: string) => ({ data: dossier(questionId), isError: false }),
}))
vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useCloseQuestionReports: () => ({ mutateAsync: send.close }),
  useArchiveQuestion: () => ({ mutateAsync: send.archive }),
  useReinstateQuestion: () => ({ mutateAsync: send.reinstate }),
  useSuspendQuestion: () => ({ mutateAsync: vi.fn() }),
}))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/moderation/questions', element: <ModerationQuestionsPage /> },
      { path: '/moderation/questions/:questionId', element: <ModerationQuestionPage /> },
      { path: '/me/topics/:topicId/questions/:questionId', element: <p>Éditeur</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

/** Le menu ⋯, puis l'action confirmée du dialogue global. */
function choose(label: string) {
  fireEvent.click(screen.getByRole('button', { name: "Plus d'actions" }))
  fireEvent.click(screen.getByRole('menuitem', { name: label }))
  void useDialogStore.getState().current?.actions[0]?.onClick?.()
}

describe('Modération › Questions', () => {
  beforeEach(() => {
    served.dossier = {}
    for (const action of Object.values(send)) action.mockReset().mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it('opens a question on the list it comes from', async () => {
    const router = open('/moderation/questions')
    expect(read).toHaveBeenLastCalledWith({ closed: false, sort: 'RECENT_REPORT' })
    fireEvent.click(screen.getByRole('button', { name: 'Traitées' }))
    expect(read).toHaveBeenLastCalledWith({ closed: true, sort: 'RECENT_REPORT' })

    fireEvent.click(screen.getByRole('button', { name: /Première.*Suspendue · 1 signalement · Rome/ }))
    await waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/moderation/questions/q1', search: '?filter=handled' }))
    expect(read).toHaveBeenLastCalledWith({ closed: true, sort: 'RECENT_REPORT' })
  })

  it('names who reported, closed reports included', () => {
    open('/moderation/questions/q1')
    expect(screen.getByText('Sofia')).toBeTruthy()
    expect(screen.getByText('Compte supprimé')).toBeTruthy()
    expect(screen.getByText('Clos sans modification')).toBeTruthy()
    expect(screen.getByText('1 signalement ouvert')).toBeTruthy()
  })

  it('puts the question back in play, closes its reports, then shows the next one', async () => {
    const router = open('/moderation/questions/q1')
    choose('Remettre en jeu')
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/questions/q2'))
    expect(send.reinstate).toHaveBeenCalledWith({ path: { questionId: 'q1' }, body: { note: null } })
    expect(send.close).toHaveBeenCalledWith({ path: { questionId: 'q1' }, body: { outcome: 'DISMISSED', note: null } })
  })

  it('stays on a handled question, whose archiving closes nothing', async () => {
    const [, closed] = dossier('q1').reports
    served.dossier = { reports: closed ? [closed] : [], reasons: [], status: 'APPROVED', actions: ['EDIT', 'ARCHIVE'] }
    const router = open('/moderation/questions/q1')
    expect(screen.queryByRole('button', { name: 'Clore' })).toBeNull()
    choose('Archiver')
    await waitFor(() => expect(send.archive).toHaveBeenCalled())
    expect(send.close).not.toHaveBeenCalled()
    expect(router.state.location.pathname).toBe('/moderation/questions/q1')
    fireEvent.click(screen.getByRole('button', { name: 'Modifier' }))
    await waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/me/topics/t1/questions/q1', search: '' }))
  })
})
