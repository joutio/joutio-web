import type { ModerationScreen } from '@joutio/client/workshop'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ModerationPage } from './moderation-page'

const read = vi.hoisted(() => vi.fn())
const served = {
  pending: {
    content: [
      { question: { questionId: 'q1', text: 'Énoncé q1', answers: { A: 'a', B: 'b', C: 'c', D: 'd' }, imageUrl: null, imageAlt: null }, correctAnswer: 'A', mine: false, actions: [] },
    ],
    totalElements: 24,
  },
  reported: [{ questionId: 'q2', text: 'Énoncé q2', suspended: false, openReports: 3, reasons: [{ reason: 'ANSWERS', count: 3 }] }],
} as unknown as ModerationScreen

vi.mock('@joutio/client/account', async (original) => ({
  ...(await original<typeof import('@joutio/client/account')>()),
  useSessionScreen: () => ({ data: { player: { pseudonym: 'Ada' } } }),
}))
vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useApproveQuestion: () => ({ mutateAsync: vi.fn() }),
  useModerationScreen: (...asked: unknown[]) => {
    read(...asked)
    return { data: { pages: [served] }, isPending: false, isError: false, hasNextPage: false }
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

function open() {
  const router = createMemoryRouter([{ path: '/me/topics/:topicId/moderation', element: <ModerationPage /> }], { initialEntries: ['/me/topics/t1/moderation'] })
  render(<RouterProvider router={router} />)
}

describe('ModerationPage', () => {
  afterEach(cleanup)

  it('shows what waits as a badge on the tabs, and the total in the page', () => {
    open()
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['À valider9+', 'Signalements1'])
    expect(screen.getByText('24 questions')).toBeTruthy()
  })

  it('asks the server for the chosen order', () => {
    open()
    expect(read).toHaveBeenLastCalledWith('t1', 'RECENT')
    fireEvent.click(screen.getByRole('button', { name: 'Plus récentes' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Plus anciennes' }))
    expect(read).toHaveBeenLastCalledWith('t1', 'OLDEST')
  })
})
