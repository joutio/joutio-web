import type { StaffQuestionScreen } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDialogStore } from '@/shared/dialog'
import { QuestionReportsPage } from './question-reports-page'

const served = vi.hoisted(() => ({ staff: true, dossier: {} as Partial<StaffQuestionScreen> }))
const send = vi.hoisted(() => ({ close: vi.fn(), archive: vi.fn(), reinstate: vi.fn(), suspend: vi.fn() }))

const topic = { topicId: 't1', name: 'Rome', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true } as const
const dossier = (questionId: string): StaffQuestionScreen => ({
  topic,
  queue: ['q1', 'q2'],
  question: { questionId, text: `Énoncé ${questionId}`, answers: { A: 'a', B: 'b', C: 'c', D: 'd' }, imageUrl: null, imageAlt: null },
  correctAnswer: 'A',
  status: 'SUSPENDED',
  actions: ['EDIT', 'REINSTATE', 'ARCHIVE', 'DELETE'],
  reported: null,
  reports: [
    { reportId: 'r1', reporter: { playerId: 'p1', pseudonym: 'Sofia', avatar: null, premium: false, suspended: false, guest: false }, reasons: ['ANSWERS'], comment: 'faux', language: 'fr', createdAt: '2026-12-01T10:00:00Z', status: 'OPEN' },
    { reportId: 'r2', reporter: null, reasons: ['IMAGE'], comment: null, language: 'fr', createdAt: '2026-11-01T10:00:00Z', status: 'DISMISSED' },
  ],
  reasons: [{ reason: 'ANSWERS', count: 1 }],
  history: null,
  ...served.dossier,
})

vi.mock('@joutio/client/account', async (original) => ({
  ...(await original<typeof import('@joutio/client/account')>()),
  useSessionScreen: () => ({ data: { staff: served.staff } }),
}))
vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useModerationQuestionScreen: (questionId: string) => ({ data: dossier(questionId), isError: false }),
}))
vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useCloseQuestionReports: () => ({ mutateAsync: send.close }),
  useArchiveQuestion: () => ({ mutateAsync: send.archive }),
  useReinstateQuestion: () => ({ mutateAsync: send.reinstate }),
  useSuspendQuestion: () => ({ mutateAsync: send.suspend }),
  useQuestionReportsScreen: (_topicId: string, questionId: string) => {
    const { topic, queue, question, correctAnswer, reasons, reports } = dossier(questionId)
    const open = reports.filter(({ status }) => status === 'OPEN').map(({ reporter: _reporter, status: _status, ...report }) => report)
    return { data: { topic, queue, question, correctAnswer, reasons, open, suspended: true, reported: null, history: null, highlight: null }, isError: false }
  },
}))

// jsdom n'a ni mise en page ni défilement.
class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

const REPORTS = '/me/topics/t1/reports/q1'

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/me/topics/:topicId/reports/:questionId', element: <QuestionReportsPage /> },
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

describe('Signalements d’une question', () => {
  beforeEach(() => {
    served.dossier = {}
    served.staff = true
    for (const action of Object.values(send)) action.mockReset().mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it('names who reported to the staff, closed reports included', () => {
    open(REPORTS)
    expect(screen.getByText('Sofia')).toBeTruthy()
    expect(screen.getByText('Compte supprimé')).toBeTruthy()
    expect(screen.getByText('Clos sans modification')).toBeTruthy()
    expect(screen.getByText('1 signalement ouvert')).toBeTruthy()
  })

  it('never tells the team who reported, nor offers the staff menu', () => {
    served.staff = false
    open(REPORTS)
    expect(screen.getByText('1 signalement ouvert')).toBeTruthy()
    expect(screen.queryByText('Sofia')).toBeNull()
    expect(screen.queryByText('Compte supprimé')).toBeNull()
    expect(screen.queryByRole('button', { name: "Plus d'actions" })).toBeNull()
  })

  it('suspends a question in play, which stays on screen with its reports', async () => {
    served.dossier = { status: 'APPROVED', actions: ['EDIT', 'SUSPEND', 'ARCHIVE'] }
    open(REPORTS)
    choose('Suspendre')
    await waitFor(() => expect(send.suspend).toHaveBeenCalledWith({ path: { questionId: 'q1' }, body: { note: null } }))
    expect(send.close).not.toHaveBeenCalled()
    expect(screen.getByText('Rome · 1 / 2')).toBeTruthy()
  })

  it('puts the question back in play, closes its reports, then shows the next one', async () => {
    open(REPORTS)
    choose('Remettre en jeu')
    await waitFor(() => expect(screen.getByText('Rome · 2 / 2')).toBeTruthy())
    expect(send.reinstate).toHaveBeenCalledWith({ path: { questionId: 'q1' }, body: { note: null } })
    expect(send.close).toHaveBeenCalledWith({ path: { questionId: 'q1' }, body: { outcome: 'DISMISSED', note: null } })
  })

  it('stays on a handled question, whose archiving closes nothing', async () => {
    const [, closed] = dossier('q1').reports
    served.dossier = { reports: closed ? [closed] : [], reasons: [], status: 'APPROVED', actions: ['EDIT', 'ARCHIVE'] }
    const router = open(REPORTS)
    expect(screen.queryByRole('button', { name: 'Clore' })).toBeNull()
    choose('Archiver')
    await waitFor(() => expect(send.archive).toHaveBeenCalled())
    expect(send.close).not.toHaveBeenCalled()
    expect(screen.getByText('Rome · 1 / 2')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Modifier' }))
    await waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/me/topics/t1/questions/q1', search: '' }))
  })
})
