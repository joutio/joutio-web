import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { QuestionsPage } from './questions-page'

const session = vi.hoisted(() => ({ staff: false }))

vi.mock('@joutio/client/account', async (original) => ({
  ...(await original<typeof import('@joutio/client/account')>()),
  useSessionScreen: () => ({ data: { staff: session.staff } }),
}))
vi.mock('../hooks/use-workshop', () => ({ useCreationQuota: () => ({ premium: true, maxQuestionsPerTopic: 150 }) }))
vi.mock('@joutio/client/workshop', async (original) => ({
  ...(await original<typeof import('@joutio/client/workshop')>()),
  useWorkshopTopicScreen: () => ({ data: undefined }),
  useWorkshopQuestionsScreen: () => {
    const page = { content: [], pageNumber: 0, pageSize: 10, totalElements: 0, totalPages: 0, sorts: [], first: true, last: true, empty: true }
    return { data: { pages: [{ status: 'PUBLISHED', actions: ['ADD_QUESTION'], questions: { count: 30, max: 30 }, page }] }, isSuccess: true, isPending: false, isError: false, isRefetching: false, isFetchingNextPage: false, hasNextPage: false, fetchNextPage: vi.fn(), refetch: vi.fn() }
  },
}))

class Observer {
  observe() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', Observer)
vi.stubGlobal('IntersectionObserver', Observer)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))
HTMLElement.prototype.scrollTo = () => undefined

const add = () => {
  render(
    <MemoryRouter>
      <QuestionsPage />
    </MemoryRouter>,
  )
  return screen.getAllByRole('button', { name: 'Ajouter une question' })[0] as HTMLButtonElement
}

describe('Questions au plafond du sujet', () => {
  afterEach(cleanup)

  it('stops a Premium player', () => {
    session.staff = false
    expect(add().disabled).toBe(true)
  })

  it('never stops the staff', () => {
    session.staff = true
    expect(add().disabled).toBe(false)
  })
})
