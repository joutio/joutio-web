import type { BugReportItem, BugReportScreen } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { BugReportPage } from './bug-report-page'
import { BugReportsPage } from './bug-reports-page'

const read = vi.hoisted(() => vi.fn())
const close = vi.hoisted(() => vi.fn())
const served = vi.hoisted(() => ({ closedAt: null as string | null }))

const item: BugReportItem = {
  bugId: 'b1',
  description: 'Le bouton Jouer ne répond plus.',
  platform: 'ANDROID',
  appVersion: '0.42.0',
  screenshot: false,
  receivedAt: '2026-12-01T10:00:00Z',
  closedAt: null,
}

vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useBugReportsScreen: (filters: { closed: boolean }) => {
    read(filters)
    const content = filters.closed ? [] : [item]
    return { data: { pages: [{ waiting: 1, bugs: { content, pageNumber: 0, pageSize: 20, totalElements: content.length } }] }, isPending: false, isError: false, hasNextPage: false }
  },
  useBugReportScreen: () => {
    const { screenshot: _, ...known } = item
    const bug: BugReportScreen = {
      ...known,
      screenshotUrl: null,
      clientVersion: '0.41.0',
      serverVersion: '0.2.0',
      device: 'Android 16 · OnePlus 15',
      reporter: null,
      email: 'ana@exemple.fr',
      closedAt: served.closedAt,
      actions: served.closedAt ? [] : ['CLOSE'],
    }
    return { data: bug, isError: false }
  },
  useCloseBugReport: () => ({ mutate: close, isPending: false }),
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
      { path: '/moderation/bugs', element: <BugReportsPage /> },
      { path: '/moderation/bugs/:bugId', element: <BugReportPage /> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
}

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  served.closedAt = null
})

describe('Modération › Bugs', () => {
  it("liste ceux qui attendent, puis ouvre le détail d'un bug", () => {
    open('/moderation/bugs')
    expect(read).toHaveBeenCalledWith({ closed: false, sort: 'RECENT' })
    fireEvent.click(screen.getByText('Le bouton Jouer ne répond plus.'))
    expect(screen.getByText('Android 16 · OnePlus 15')).toBeTruthy()
    expect(screen.getByText('ana@exemple.fr')).toBeTruthy()
  })

  it('le marque comme traité ; traité, il ne propose plus rien', () => {
    open('/moderation/bugs/b1')
    fireEvent.click(screen.getByRole('button', { name: 'Marquer comme traité' }))
    expect(close).toHaveBeenCalledWith({ path: { id: 'b1' } }, expect.anything())
    cleanup()
    served.closedAt = '2026-12-02T10:00:00Z'
    open('/moderation/bugs/b1')
    expect(screen.queryByRole('button', { name: 'Marquer comme traité' })).toBeNull()
  })
})
