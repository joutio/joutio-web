import type { AdminUserRow, StaffPlayerScreen } from '@joutio/client/moderation'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDialogStore } from '@/shared/dialog'
import { ModerationPlayerPage } from './moderation-player-page'
import { ModerationPlayerPastPage } from './moderation-player-past-page'
import { ModerationPlayerReportsPage } from './moderation-player-reports-page'
import { ModerationPlayersPage } from './moderation-players-page'
import { CloseReportsPage, GrantPremiumPage, ReinstatePlayerPage, RevokePremiumPage, SuspendPlayerPage } from './player-decision-pages'

const read = vi.hoisted(() => ({ players: vi.fn(), reports: vi.fn() }))
const decided = vi.hoisted(() => ({ suspend: vi.fn(), reinstate: vi.fn(), close: vi.fn(), grant: vi.fn(), revoke: vi.fn(), remove: vi.fn() }))
const served = vi.hoisted(() => ({ file: {} as Partial<StaffPlayerScreen>, empty: false }))

const card = (playerId: string, pseudonym: string) => ({ playerId, pseudonym, avatar: null, premium: false, suspended: false, guest: false })
const account: AdminUserRow['account'] = {
  userId: 'u1',
  email: 'sofia@exemple.fr',
  status: 'ACTIVE',
  suspendedUntil: null,
  createdAt: '2026-10-12T10:00:00Z',
  protectedAccount: false,
  staff: false,
  openReports: 1,
  totalReports: 2,
  lastReportedAt: '2026-12-01T10:00:00Z',
}
type ReportItem = StaffPlayerScreen['latestReports'][number]
const report = (reportId: string, status: 'OPEN' | 'DISMISSED', reporter: ReportItem['reporter']): ReportItem => ({
  report: {
    reportId,
    threadId: 't1',
    targetUserId: 'u1',
    reporterId: 'p2',
    reasons: [status === 'OPEN' ? 'CHEATING' : 'SPAM'],
    comment: null,
    context: 'GAME',
    gameId: null,
    snapshot: 'Sofia',
    status,
    createdAt: '2026-12-01T10:00:00Z',
    reviewedBy: null,
    reviewedAt: null,
    resolutionNote: null,
  },
  reporter,
})
const file = (): StaffPlayerScreen => ({
  account,
  currentSuspension: null,
  currentPremium: null,
  profile: { player: card('u1', 'Sofia'), bio: null, country: null, bannerUrl: null },
  suspensions: [],
  premiums: [],
  openReports: 1,
  closedReports: 1,
  openReasons: [{ reason: 'CHEATING', count: 1 }],
  latestReports: [report('r1', 'OPEN', card('p2', 'Hugo'))],
  actions: ['SUSPEND', 'CLOSE_REPORTS'],
  ...served.file,
})

vi.mock('@joutio/client/moderation', async (original) => {
  const page = <T,>(content: T[]) => ({ content, pageNumber: 0, pageSize: 20, totalElements: content.length })
  const pages = <T,>(first: T) => ({ data: { pages: [first] }, isPending: false, isError: false, hasNextPage: false })
  return {
    ...(await original<typeof import('@joutio/client/moderation')>()),
    useModerationPlayersScreen: (filters: unknown) => {
      read.players(filters)
      return pages(page(served.empty ? [] : [{ account, player: card('u1', 'Sofia') }]))
    },
    useSuspendPlayer: () => decided.suspend,
    useReinstatePlayer: () => decided.reinstate,
    useGrantPremium: () => decided.grant,
    useRevokePremium: () => decided.revoke,
    useDeletePlayer: () => decided.remove,
    useClosePlayerReports: (...target: unknown[]) => (values: unknown) => decided.close(...target, values),
    useStaffPlayerScreen: () => ({ data: file(), isError: false }),
    useStaffPlayerReportsScreen: (userId: string, filters: { closed: boolean }) => {
      read.reports(userId, filters)
      return pages({
        total: 3,
        reasons: [
          { reason: 'CHEATING', count: 2 },
          { reason: 'SPAM', count: 1 },
        ],
        reports: page([filters.closed ? report('r2', 'DISMISSED', null) : report('r1', 'OPEN', card('p2', 'Hugo'))]),
      })
    },
  }
})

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
      { path: '/moderation/players', element: <ModerationPlayersPage /> },
      { path: '/moderation/players/:userId', element: <ModerationPlayerPage /> },
      { path: '/moderation/players/:userId/reports', element: <ModerationPlayerReportsPage /> },
      { path: '/moderation/players/:userId/suspensions', element: <ModerationPlayerPastPage past="suspensions" /> },
      { path: '/moderation/players/:userId/premium', element: <ModerationPlayerPastPage past="premium" /> },
      { path: '/moderation/players/:userId/premium/grant', element: <GrantPremiumPage /> },
      { path: '/moderation/players/:userId/premium/revocation', element: <RevokePremiumPage /> },
      { path: '/moderation/players/:userId/suspension', element: <SuspendPlayerPage /> },
      { path: '/moderation/players/:userId/reinstatement', element: <ReinstatePlayerPage /> },
      { path: '/moderation/players/:userId/reports/closure', element: <CloseReportsPage /> },
      { path: '/moderation/players/:userId/reports/:threadId/:reportId/closure', element: <CloseReportsPage /> },
      { path: '/players/:userId', element: <p>Fiche</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('Modération › Joueurs', () => {
  beforeEach(() => {
    served.file = {}
    served.empty = false
    read.players.mockClear()
    read.reports.mockClear()
    decided.suspend.mockReset().mockResolvedValue({ reportsLeft: false })
    decided.reinstate.mockReset().mockResolvedValue(undefined)
    decided.close.mockReset().mockResolvedValue(undefined)
    decided.grant.mockReset().mockResolvedValue(undefined)
    decided.revoke.mockReset().mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it('lists every player, then combines the filters in the address', async () => {
    const router = open('/moderation/players')
    expect(read.players).toHaveBeenLastCalledWith({ sort: 'RECENT' })
    expect(screen.getByText('sofia@exemple.fr')).toBeTruthy()
    expect(screen.getByText('1 signalement à traiter')).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: /^Trier et filtrer : / }))
    fireEvent.click(screen.getByRole('radio', { name: 'À traiter' }))
    fireEvent.click(screen.getByRole('radio', { name: 'Suspendus' }))
    expect(read.players).toHaveBeenLastCalledWith({ reports: 'OPEN', status: 'SUSPENDED', sort: 'RECENT' })
    expect(router.state.location.search).toBe('?reports=open&state=suspended')
    fireEvent.click(screen.getByRole('button', { name: /^Afficher/ }))
    fireEvent.click(await screen.findByRole('button', { name: /Sofia/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1'))
  })

  it('finds its filters back from the address, and searches without writing there', async () => {
    const router = open('/moderation/players?reasons=SPAM,CHEATING&premium=1&sort=MOST_REPORTS')
    expect(read.players).toHaveBeenLastCalledWith({ reasons: ['CHEATING', 'SPAM'], premium: true, sort: 'MOST_REPORTS' })
    fireEvent.change(screen.getByRole('searchbox', { hidden: true }), { target: { value: 'theo@exemple.fr' } })
    await waitFor(() => expect(read.players).toHaveBeenLastCalledWith(expect.objectContaining({ q: 'theo@exemple.fr', premium: true })))
    expect(router.state.location.search).not.toContain('theo')
    // Un e-mail reste hors de l'adresse, mais survit au rechargement, et à un filtre.
    await waitFor(() => expect(router.state.location.state).toEqual({ query: 'theo@exemple.fr' }))
  })

  it('tells nothing to do from nobody found', () => {
    served.empty = true
    open('/moderation/players?reports=open')
    expect(screen.getByText('Rien à traiter')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /^Trier et filtrer : / }))
    fireEvent.click(screen.getByRole('switch', { name: 'Premium' }))
    expect(screen.getByText('Aucun joueur trouvé')).toBeTruthy()
  })

  it('shows what is left to judge, the handled reports on their page', async () => {
    const router = open('/moderation/players/u1')
    expect(screen.getByText('1 signalement à traiter')).toBeTruthy()
    expect(screen.getByText('Triche')).toBeTruthy()
    // Tout est à l'écran : ni résumé des motifs, ni page à ouvrir.
    expect(screen.queryByText('Triche · 1')).toBeNull()
    expect(screen.queryByText(/Suspendu/)).toBeNull()
    // Rien à lire : la ligne n'ouvre rien.
    fireEvent.click(screen.getByRole('button', { name: /Suspensions/ }))
    expect(router.state.location.pathname).toBe('/moderation/players/u1')

    fireEvent.click(screen.getByRole('button', { name: /Signalements traités/ }))
    await waitFor(() => expect(read.reports).toHaveBeenLastCalledWith('u1', { closed: true }))
    expect(screen.getByText('Sans suite')).toBeTruthy()
    expect(screen.getByText('Compte supprimé')).toBeTruthy()
    await act(() => router.navigate(-1))
    fireEvent.click(screen.getByRole('button', { name: /Hugo/ }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/players/p2'))
  })

  it('sums up a much reported player, then filters their reports by reason', async () => {
    served.file = {
      openReports: 128,
      openReasons: [
        { reason: 'CHEATING', count: 90 },
        { reason: 'SPAM', count: 38 },
      ],
    }
    const router = open('/moderation/players/u1')
    expect(screen.getByText('Triche · 90')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Voir les 128 signalements' }))
    await waitFor(() => expect(read.reports).toHaveBeenLastCalledWith('u1', { closed: false }))
    fireEvent.click(screen.getByRole('button', { name: 'Spam · 1' }))
    expect(read.reports).toHaveBeenLastCalledWith('u1', { closed: false, reason: 'SPAM' })
    expect(router.state.location.search).toBe('?reason=SPAM')
    // Un autre onglet a d'autres motifs.
    fireEvent.click(screen.getByRole('radio', { name: 'Traités' }))
    expect(read.reports).toHaveBeenLastCalledWith('u1', { closed: true })
  })

  it('says why and until when a player is suspended', () => {
    const suspension: StaffPlayerScreen['suspensions'][number] = {
      suspensionId: 's1',
      reason: 'CHEATING',
      note: null,
      suspendedBy: 'a1',
      suspendedAt: '2026-12-01T10:00:00Z',
      suspendedUntil: '2027-01-05T10:00:00Z',
      reinstatedAt: null,
      reinstatedBy: null,
      reinstatementReason: null,
      reinstatementNote: null,
    }
    served.file = { currentSuspension: suspension, suspensions: [suspension] }
    open('/moderation/players/u1')
    expect(screen.getByText('Suspendu · triche')).toBeTruthy()
    expect(screen.getByText("Jusqu'au 5 janv. 2027")).toBeTruthy()
  })

  it('suspends once a reason and a duration are chosen, and closes the reports along', async () => {
    const router = open('/moderation/players/u1')
    fireEvent.click(screen.getByRole('button', { name: 'Suspendre le joueur' }))
    const send = await screen.findByRole('button', { name: 'Suspendre le joueur' })
    expect(send).toHaveProperty('disabled', true)
    fireEvent.click(screen.getByRole('button', { name: /Motif/ }))
    fireEvent.click(await screen.findByRole('radio', { name: 'Triche' }))
    fireEvent.click(screen.getByRole('button', { name: '7 jours' }))
    await waitFor(() => expect(send).toHaveProperty('disabled', false))
    fireEvent.click(send)
    await waitFor(() => expect(decided.suspend).toHaveBeenCalledWith({ reason: 'CHEATING', duration: 'WEEK', note: '', closeReports: true }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1'))
  })

  it('stays on the decision when the server refuses it', async () => {
    decided.close.mockRejectedValue({ statusCode: 500 })
    const router = open('/moderation/players/u1/reports/closure')
    fireEvent.click(screen.getByRole('radio', { name: /Sans suite/ }))
    const send = screen.getByRole('button', { name: 'Clore le signalement' })
    await waitFor(() => expect(send).toHaveProperty('disabled', false))
    fireEvent.click(send)
    await waitFor(() => expect(decided.close).toHaveBeenCalledWith('u1', undefined, { outcome: 'DISMISSED', note: '' }))
    await waitFor(() => expect(send).toHaveProperty('disabled', false))
    expect(router.state.location.pathname).toBe('/moderation/players/u1/reports/closure')
  })

  it('closes a single report from its card', async () => {
    const router = open('/moderation/players/u1/reports')
    fireEvent.click(screen.getByRole('button', { name: 'Clore le signalement : Triche' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1/reports/t1/r1/closure'))
    fireEvent.click(screen.getByRole('radio', { name: /Traité/ }))
    const send = screen.getByRole('button', { name: 'Clore le signalement' })
    await waitFor(() => expect(send).toHaveProperty('disabled', false))
    fireEvent.click(send)
    await waitFor(() => expect(decided.close).toHaveBeenCalledWith('u1', { threadId: 't1', reportId: 'r1' }, { outcome: 'RESOLVED', note: '' }))
  })

  it('offers only what the server allows, and sends back from a decision it no longer does', async () => {
    served.file = { actions: ['REINSTATE'], openReports: 0, openReasons: [], latestReports: [] }
    const router = open('/moderation/players/u1/suspension')
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1'))
    expect(screen.queryByRole('button', { name: 'Suspendre le joueur' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Réactiver le joueur' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Réactiver le joueur' }))
    await waitFor(() => expect(decided.reinstate).toHaveBeenCalledWith({ note: '' }))
  })

  it('deletes the account once confirmed, then leaves the file', async () => {
    served.file = { actions: ['SUSPEND', 'DELETE'] }
    decided.remove.mockResolvedValueOnce(undefined)
    const router = open('/moderation/players/u1')
    fireEvent.click(screen.getByRole('button', { name: 'Supprimer le compte' }))
    expect(decided.remove).not.toHaveBeenCalled()
    const dialog = useDialogStore.getState().current
    expect(dialog?.title).toBe('Supprimer le compte de Sofia ?')
    await act(async () => dialog?.actions?.[0]?.onClick?.())
    expect(decided.remove).toHaveBeenCalled()
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players'))
  })

  it('never offers to delete an account the server protects', () => {
    served.file = { actions: ['SUSPEND'] }
    open('/moderation/players/u1')
    expect(screen.queryByRole('button', { name: 'Supprimer le compte' })).toBeNull()
  })

  it('filters the staff, and the file tells the role', async () => {
    const router = open('/moderation/players')
    fireEvent.click(screen.getByRole('button', { name: /^Trier et filtrer : / }))
    fireEvent.click(screen.getByRole('switch', { name: 'Staff' }))
    await waitFor(() => expect(router.state.location.search).toBe('?staff=1'))
    expect(read.players).toHaveBeenLastCalledWith({ sort: 'RECENT', staff: true })
    cleanup()
    served.file = { account: { ...account, staff: true } }
    open('/moderation/players/u1')
    expect(screen.getByText('Rôle')).toBeTruthy()
    expect(screen.getByText('Staff')).toBeTruthy()
  })

  it('gives Premium from its page, even without history, once a duration is chosen', async () => {
    served.file = { actions: ['SUSPEND', 'GRANT_PREMIUM'] }
    const router = open('/moderation/players/u1')
    fireEvent.click(screen.getByRole('button', { name: /^Premium/ }))
    expect(await screen.findByText('Jamais eu Premium')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Donner Premium' }))
    const submit = await screen.findByRole<HTMLButtonElement>('button', { name: 'Donner Premium' })
    expect(submit.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: '7 jours' }))
    await waitFor(() => expect(submit.disabled).toBe(false))
    fireEvent.click(submit)
    await waitFor(() => expect(decided.grant).toHaveBeenCalledWith({ duration: 'WEEK' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1/premium'))
  })

  it('removes the current Premium with a note, and never opens a decision the server refuses', async () => {
    const premium = { premiumId: 'pr1', source: 'MANUAL', grantedAt: '2026-12-01T10:00:00Z', premiumUntil: null, revokedAt: null, revocationNote: null } as unknown as StaffPlayerScreen['premiums'][number]
    served.file = { currentPremium: premium, premiums: [premium], actions: ['REVOKE_PREMIUM'] }
    open('/moderation/players/u1/premium/revocation')
    expect(screen.getByText(/^Son droit \(sans limite\)/)).toBeTruthy()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Fin du test' } })
    const submit = screen.getByRole<HTMLButtonElement>('button', { name: 'Retirer Premium' })
    await waitFor(() => expect(submit.disabled).toBe(false))
    fireEvent.click(submit)
    await waitFor(() => expect(decided.revoke).toHaveBeenCalledWith({ note: 'Fin du test' }))
    cleanup()
    const router = open('/moderation/players/u1/premium/grant')
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1'))
  })

  it('keeps nothing of a deleted account, and an empty page leads back to the file', async () => {
    served.file = { account: { ...account, status: 'DELETED', email: '' }, profile: null, actions: [], openReports: 0, openReasons: [], latestReports: [] }
    const router = open('/moderation/players/u1/suspensions')
    await waitFor(() => expect(router.state.location.pathname).toBe('/moderation/players/u1'))
    expect(screen.getByText('Compte supprimé')).toBeTruthy()
    expect(screen.queryByText('Inscription')).toBeNull()
  })
})
