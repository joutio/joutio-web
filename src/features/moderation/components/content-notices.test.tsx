import type { ContentNoticeItem, ContentNoticeScreen } from '@joutio/client/moderation'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ContentNoticePage } from './content-notice-page'
import { ContentNoticesPage } from './content-notices-page'
import { DecideNoticePage } from './decide-notice-page'
import { ModerationHomePage } from './moderation-home-page'
import { PlayerReportLinkPage } from './player-report-link-page'

const read = vi.hoisted(() => vi.fn())
const decided = vi.hoisted(() => vi.fn())
const served = vi.hoisted(() => ({ notice: {} as Partial<ContentNoticeScreen>, empty: false, waiting: { players: 3, notices: 12 }, purgeable: 0, report: {} as { data?: { account: { userId: string } }; isError?: boolean } }))

const topic = { topicId: 't1', name: 'Harry Potter', category: 'MOVIES' as const, bannerUrl: null, pictogramUrl: null, official: false }
const item: ContentNoticeItem = {
  noticeId: 'n1',
  category: 'COPYRIGHT',
  topic,
  contentUrl: 'https://go.joutio.com/t/t1',
  notifierName: 'Claire Vasseur',
  receivedAt: '2026-12-01T10:00:00Z',
  decision: null,
  decidedAt: null,
}
const notice = (): ContentNoticeScreen => ({
  ...item,
  description: 'La couverture est reprise sans autorisation.',
  rightsEvidence: null,
  notifierEmail: 'claire@exemple.fr',
  notifierQuality: 'REPRESENTATIVE',
  reporter: null,
  decisionReason: null,
  actions: ['DECIDE'],
  ...served.notice,
})

vi.mock('@joutio/client/moderation', async (original) => ({
  ...(await original<typeof import('@joutio/client/moderation')>()),
  useContentNoticesScreen: (filters: { topicId?: string }) => {
    read(filters)
    const content = served.empty ? [] : [item]
    const first = { topic: filters.topicId ? topic : null, waiting: content.length, notices: { content, pageNumber: 0, pageSize: 20, totalElements: content.length } }
    return { data: { pages: [first] }, isPending: false, isError: false, hasNextPage: false }
  },
  useModerationHomeScreen: () => ({ data: served.waiting }),
  useStaffMediaStats: () => ({ data: { orphanObjectCount: served.purgeable, danglingAssetCount: 0 } }),
  usePlayerReportScreen: () => served.report,
  useContentNoticeScreen: () => ({ data: notice(), isError: false }),
  useDecideContentNotice: () => decided,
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
      { path: '/moderation/notices', element: <ContentNoticesPage /> },
      { path: '/moderation/notices/:noticeId', element: <ContentNoticePage /> },
      { path: '/moderation/notices/:noticeId/decision', element: <DecideNoticePage /> },
      { path: '/me/topics/:topicId', element: <p>Mon sujet</p> },
      { path: '/moderation', element: <ModerationHomePage /> },
      { path: '/moderation/reports/:reportId', element: <PlayerReportLinkPage /> },
      { path: '/moderation/players/:userId', element: <p>Dossier</p> },
      { path: '/notifications', element: <p>Boîte</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('Modération, depuis une alerte', () => {
  afterEach(cleanup)

  it('counts what waits on each row, and shows nothing at zero', () => {
    served.waiting = { players: 3, notices: 12 }
    served.purgeable = 6
    open('/moderation')
    expect(screen.getByRole('button', { name: /Médias.*6 à traiter/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Joueurs.*3 à traiter/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Contenus.*12 à traiter/ })).toBeTruthy()
    cleanup()
    served.waiting = { players: 0, notices: 0 }
    served.purgeable = 0
    open('/moderation')
    expect(screen.queryByText(/à traiter/)).toBeNull()
  })

  it('replaces the report with the file of its player, or goes back to the inbox once erased', async () => {
    served.report = { data: { account: { userId: 'u1' } } }
    const router = open('/moderation/reports/r1')
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1'))
    cleanup()
    served.report = { isError: true }
    open('/moderation/reports/r1')
    await waitFor(() => expect(screen.getByText('Boîte')).toBeTruthy())
  })
})

describe('Modération › Contenus', () => {
  beforeEach(() => {
    served.notice = {}
    served.empty = false
    read.mockClear()
    decided.mockReset().mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it('lists what waits, then what is decided, the tab in the address', async () => {
    const router = open('/moderation/notices')
    expect(read).toHaveBeenLastCalledWith({ decided: false, sort: 'RECENT' })
    expect(screen.getByText('1 signalement')).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Décidés' }))
    expect(read).toHaveBeenLastCalledWith({ decided: true, sort: 'RECENT' })
    expect(router.state.location.search).toBe('?tab=decided')
    fireEvent.click(screen.getByRole('button', { name: /Droit d'auteur.*Harry Potter/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/notices/n1'))
  })

  it('reads the notices of one topic, naming the notifier instead', async () => {
    const router = open('/moderation/notices?topic=t1')
    expect(read).toHaveBeenLastCalledWith({ topicId: 't1', decided: false, sort: 'RECENT' })
    fireEvent.click(screen.getByRole('button', { name: /Claire Vasseur/ }))
    await waitFor(() => expect(router.state.location).toMatchObject({ pathname: '/moderation/notices/n1', search: '?topic=t1' }))
    expect(screen.queryByText('Ouvrir le sujet')).toBeNull()
  })

  it('has nothing to do', () => {
    served.empty = true
    open('/moderation/notices')
    expect(screen.getByText('Rien à traiter')).toBeTruthy()
  })

  it('decides from its own screen, once an outcome and a reason are given', async () => {
    const router = open('/moderation/notices/n1')
    expect(screen.getByText('Ouvrir le sujet')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Décider' }))
    const send = await screen.findByRole<HTMLButtonElement>('button', { name: 'Enregistrer la décision' })
    fireEvent.click(screen.getByRole('radio', { name: /Sans suite/ }))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: '   ' } })
    expect(send.disabled).toBe(true)
    fireEvent.change(screen.getByRole('textbox'), { target: { value: ' Rien ' } })
    await waitFor(() => expect(send.disabled).toBe(false))
    fireEvent.click(send)
    await waitFor(() => expect(decided).toHaveBeenCalledWith({ decision: 'REJECTED', reason: 'Rien' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/notices/n1'))
  })

  it('shows a decision taken, and no longer opens the form', async () => {
    served.notice = { decision: 'TOPIC_CLOSED', decisionReason: 'Copie', decidedAt: '2026-12-02T10:00:00Z', actions: [] }
    const router = open('/moderation/notices/n1/decision')
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/notices/n1'))
    expect(screen.getByText('Sujet fermé')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Décider' })).toBeNull()
  })

  it('opens only a web address, never what a notifier merely wrote', () => {
    served.notice = { topic: null, contentUrl: 'javascript:alert(1)' }
    open('/moderation/notices/n1')
    expect(screen.getByText('javascript:alert(1)')).toBeTruthy()
    expect(screen.queryByText("S'ouvre dans le navigateur")).toBeNull()
  })
})
