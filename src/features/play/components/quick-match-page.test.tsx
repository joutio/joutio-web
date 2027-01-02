import type { WaitingPlayer } from '@joutio/client/game'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLanguageStore } from '@/lib/i18n'
import { QuickMatchPage } from './quick-match-page'
import { QuickMatchPresencePage } from './quick-match-presence-page'

type DeckOptions = { onFound: (roomId: string, player: WaitingPlayer) => void; onRefused: (error: { type?: string }, player: WaitingPlayer) => void }

type PresenceOptions = { present: boolean; onFound: (match: unknown) => void }

const { served, presence, update, createRoom, challenge, review, leave, info, options } = vi.hoisted(() => ({
  served: { players: [] as unknown[], cards: [] as unknown[], friends: [] as unknown[], status: 'online', visible: true },
  presence: { current: undefined as unknown as { present: boolean; onFound: (match: unknown) => void } },
  update: vi.fn(),
  createRoom: vi.fn(),
  challenge: vi.fn(),
  review: vi.fn(),
  leave: vi.fn(),
  info: vi.fn(),
  options: { current: undefined as unknown },
}))

const seeker = {
  player: { player: { playerId: 'p1', pseudonym: 'zoe', avatar: null, premium: false }, rating: 1200, country: null },
  title: null,
  wins: 1,
  duels: 2,
  ratingToWin: 16,
}
const zoe = { key: 'm1', quickMatch: false, seeker, topic: null, startedAt: '2027-01-01T10:00:00Z', deadlineAt: '2027-01-01T10:01:00Z' } as unknown as WaitingPlayer

const topic = { topicId: 't1', name: 'Rome antique', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true }

vi.mock('@joutio/client/core', async (original) => ({ ...(await original<typeof import('@joutio/client/core')>()), useConnectionStatus: () => served.status }))
vi.mock('@joutio/client/game', async (original) => ({
  ...(await original<typeof import('@joutio/client/game')>()),
  useSearchesScreen: () => ({ data: { searches: [], quickMatches: [] }, isPending: false, isError: false }),
  useRoomScreen: () => ({ data: undefined }),
  useCancelRoom: () => ({ mutate: vi.fn(), isPending: false, isSuccess: false }),
  useSeekerDeck: (_players: unknown, given: unknown) => {
    options.current = given
    return { cards: served.cards, waiting: served.players.map((player) => ({ player, secondsLeft: 40 })), choosing: false, leave, review, onRelease: vi.fn(), onExited: vi.fn() }
  },
}))
vi.mock('@joutio/client/home', async (original) => ({
  ...(await original<typeof import('@joutio/client/home')>()),
  useQuickMatch: () => ({ card: { ...seeker, player: { player: { pseudonym: 'moi' } } }, visible: served.visible, topic: null, alerted: false, waiting: 0 }),
  useQuickMatchPresence: (given: PresenceOptions) => void (presence.current = given),
  useUpdateQuickMatchPreferences: () => ({ mutate: update, isPending: false }),
}))
vi.mock('@joutio/client/player', async (original) => ({ ...(await original<typeof import('@joutio/client/player')>()), useSocialScreen: () => ({ data: { pages: [{ players: { content: served.friends } }] } }) }))
vi.mock('../hooks/use-play', () => ({ useCreatePrivateRoom: () => ({ start: createRoom, isPending: false }), useChallengePlayer: () => ({ start: challenge, isPending: false }) }))
vi.mock('@/features/quick-match', () => ({
  PlayerSeekerCard: ({ seeker }: { seeker: { player: { player: { pseudonym: string } } } }) => <p>{`carte ${seeker.player.player.pseudonym}`}</p>,
}))
vi.mock('./matchmaking-stage', () => ({ MatchmakingStage: ({ found, announce }: { found?: boolean; announce?: string }) => <p>{found ? ['scène', announce].filter(Boolean).join(' ') : ''}</p> }))
vi.mock('@/features/duel', () => ({ useVersusTransition: () => vi.fn() }))
vi.mock('@/features/topics', () => ({
  TopicPickerSheet: ({ open, onPick }: { open: boolean; onPick: (topic: unknown) => void }) => (open ? <button onClick={() => onPick(topic)}>feuille</button> : null),
}))
vi.mock('@/lib/realtime', () => ({ useServerClock: () => undefined }))
vi.mock('@/shared/toast', async (original) => ({ ...(await original<typeof import('@/shared/toast')>()), toast: { info } }))

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    disconnect() {}
    unobserve() {}
  },
)
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))

const open = (path = '/quick-match') =>
  render(
    <MemoryRouter initialEntries={['/quick-match', path]}>
      <Routes>
        <Route path="/quick-match" element={<QuickMatchPage />}>
          <Route path="presence" element={<QuickMatchPresencePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  )
const button = (name: string | RegExp) => screen.getByRole('button', { name })

describe('Jouer', () => {
  beforeEach(() => useLanguageStore.setState({ language: 'fr' }))
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    Object.assign(served, { players: [], cards: [], friends: [], status: 'online', visible: true })
  })

  it('personne : inviter un ami dans un salon, ou défier un abonnement en ligne', () => {
    served.friends = [{ player: { playerId: 'p2', pseudonym: 'lea', avatar: null, premium: false, suspended: false, guest: false }, presence: 'ONLINE', lastSeenAt: null }]
    open()
    fireEvent.click(button('Inviter un ami'))
    fireEvent.click(button('feuille'))
    expect(createRoom).toHaveBeenCalledWith('t1', expect.anything())
    createRoom.mock.lastCall?.[1].onSuccess()
  })

  it('ma présence : sa page pose l’interrupteur et montre ma carte, sans quitter Jouer', () => {
    open('/quick-match/presence')
    expect(screen.getByText('carte moi')).toBeTruthy()
    expect(presence.current.present).toBe(true)
    fireEvent.click(screen.getByRole('switch'))
    expect(update.mock.lastCall?.[0]).toEqual({ body: { visible: false, topicId: null } })
  })

  it('masqué : sa page ne montre aucune carte', () => {
    served.visible = false
    open('/quick-match/presence')
    expect(screen.queryByText('carte moi')).toBeNull()
  })

  it('des cartes : Passer et Jouer les font partir', () => {
    Object.assign(served, { players: [zoe], cards: [{ player: zoe, secondsLeft: 40 }] })
    open()
    fireEvent.click(button('Passer'))
    fireEvent.click(button('Jouer'))
    expect(leave.mock.calls).toEqual([['left'], ['right']])
  })

  it('toutes vues : toucher un joueur rend sa carte, Revoir les rend toutes', () => {
    served.players = [zoe]
    open()
    fireEvent.click(button(/zoe/))
    fireEvent.click(button('Revoir'))
    expect(review.mock.calls).toEqual([['m1'], []])
  })

  it('joueur choisi : l’adversaire trouvé ; déjà pris : un toast qui le nomme', async () => {
    Object.assign(served, { players: [zoe], cards: [{ player: zoe, secondsLeft: 40 }] })
    open()
    const given = options.current as DeckOptions
    given.onRefused({ type: 'urn:joutio:matchmaking:opponentAlreadyFound' }, zoe)
    expect(info).toHaveBeenCalledWith(expect.stringContaining('zoe'))
    given.onFound('r1', zoe)
    expect(await screen.findByText('scène')).toBeTruthy()
    expect(presence.current.present).toBe(false)
  })

  it('choisi par un autre : l’adversaire arrive ici, annoncé, même depuis ma présence', async () => {
    open('/quick-match/presence')
    act(() => presence.current.onFound({ roomId: 'r1', topic: null, opponent: seeker.player }))
    expect(await screen.findByText('scène zoe veut jouer avec toi')).toBeTruthy()
  })

  it('hors connexion : rien à choisir ni à régler', () => {
    Object.assign(served, { players: [zoe], status: 'offline' })
    open()
    expect(screen.queryByRole('button', { name: /Visible/ })).toBeNull()
    expect(screen.queryByRole('button', { name: /zoe/ })).toBeNull()
  })
})
