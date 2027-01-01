import type { WaitingPlayer } from '@joutio/client/game'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLanguageStore } from '@/lib/i18n'
import { QuickMatchPage } from './quick-match-page'

type DeckOptions = { onFound: (roomId: string, player: WaitingPlayer) => void; onRefused: (error: { type?: string }, player: WaitingPlayer) => void }

const { served, setReady, setTopic, review, leave, info, options } = vi.hoisted(() => ({
  served: { players: [] as unknown[], cards: [] as unknown[], status: 'online', ready: false },
  setReady: vi.fn(),
  setTopic: vi.fn(),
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
vi.mock('@/features/quick-match', () => ({
  PlayerSeekerCard: ({ seeker }: { seeker: { player: { player: { pseudonym: string } } } }) => <p>{`carte ${seeker.player.player.pseudonym}`}</p>,
  useMyQuickMatch: () => ({
    card: { ...seeker, player: { player: { pseudonym: 'moi' } } },
    waiting: 0,
    known: true,
    ready: served.ready,
    topic: null,
    pending: false,
    setReady,
    setTopic,
  }),
}))
vi.mock('./matchmaking-stage', () => ({ MatchmakingStage: ({ found }: { found?: boolean }) => <p>{found ? 'scène' : ''}</p> }))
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

const open = () =>
  render(
    <MemoryRouter>
      <QuickMatchPage />
    </MemoryRouter>,
  )
const button = (name: string | RegExp) => screen.getByRole('button', { name })

describe('Jouer', () => {
  beforeEach(() => useLanguageStore.setState({ language: 'fr' }))
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
    Object.assign(served, { players: [], cards: [], status: 'online', ready: false })
  })

  it('personne n’attend : ma carte, l’interrupteur et mon sujet', () => {
    open()
    expect(screen.getByText('carte moi')).toBeTruthy()
    fireEvent.click(screen.getByRole('switch'))
    expect(setReady).toHaveBeenCalledWith(true)
    fireEvent.click(button(/Sujet au hasard/))
    fireEvent.click(button('feuille'))
    expect(setTopic).toHaveBeenCalledWith(topic)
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
  })

  it('hors connexion : rien à choisir ni à lancer', () => {
    Object.assign(served, { players: [zoe], status: 'offline' })
    open()
    expect((screen.getByRole('switch') as HTMLButtonElement).disabled).toBe(true)
    expect(screen.queryByRole('button', { name: /zoe/ })).toBeNull()
  })
})
