import type { SearchItem } from '@joutio/client/game'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLanguageStore } from '@/lib/i18n'
import { QuickMatchPage } from './quick-match-page'

type DeckOptions = { onFound: (roomId: string, search: SearchItem) => void; onRefused: (error: { type?: string }, search: SearchItem) => void }

const { served, start, review, leave, info, options } = vi.hoisted(() => ({
  served: { searches: [] as unknown[], cards: [] as unknown[], status: 'online' },
  start: vi.fn(),
  review: vi.fn(),
  leave: vi.fn(),
  info: vi.fn(),
  options: { current: undefined as unknown },
}))

const zoe = {
  matchmakingId: 'm1',
  player: { player: { playerId: 'p1', pseudonym: 'zoe', avatar: null, premium: false }, rating: 1200, country: null },
  title: null,
  topic: null,
  wins: 1,
  duels: 2,
  ratingToWin: 16,
  startedAt: '2027-01-01T10:00:00Z',
  deadlineAt: '2027-01-01T10:01:00Z',
} as unknown as SearchItem

const topic = { topicId: 't1', name: 'Rome antique', category: 'HISTORY', bannerUrl: null, pictogramUrl: null, official: true }

vi.mock('@joutio/client/core', async (original) => ({ ...(await original<typeof import('@joutio/client/core')>()), useConnectionStatus: () => served.status }))
vi.mock('@joutio/client/game', async (original) => ({
  ...(await original<typeof import('@joutio/client/game')>()),
  useSearchesScreen: () => ({ data: { searches: served.searches, topics: [topic] }, isPending: false, isError: false }),
  useRoomScreen: () => ({ data: undefined }),
  useCancelRoom: () => ({ mutate: vi.fn(), isPending: false, isSuccess: false }),
  useSeekerDeck: (_searches: unknown, given: unknown) => {
    options.current = given
    return { cards: served.cards, searching: served.searches.map((search) => ({ search, secondsLeft: 40 })), choosing: false, leave, review, onRelease: vi.fn(), onExited: vi.fn() }
  },
}))
vi.mock('../hooks/use-play', () => ({ useStartMatchmaking: () => ({ isPending: false, start }) }))
vi.mock('./matchmaking-stage', () => ({ MatchmakingStage: ({ found }: { found?: boolean }) => <p>{found ? 'scène' : ''}</p> }))
vi.mock('@/features/duel', () => ({ useVersusTransition: () => vi.fn() }))
vi.mock('@/features/topics', () => ({ TopicPickerSheet: ({ open }: { open: boolean }) => (open ? <p>feuille</p> : null) }))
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
    Object.assign(served, { searches: [], cards: [], status: 'online' })
  })

  it('personne ne cherche : lance au hasard ou sur un sujet, d’un toucher', () => {
    open()
    fireEvent.click(button(/Sujet au hasard/))
    expect(start).toHaveBeenLastCalledWith(null, expect.anything())
    fireEvent.click(button(/Rome antique/))
    expect(start).toHaveBeenLastCalledWith('t1', expect.anything())
  })

  it('des cartes : Passer et Jouer les font partir', () => {
    Object.assign(served, { searches: [zoe], cards: [{ search: zoe, secondsLeft: 40 }] })
    open()
    fireEvent.click(button('Passer'))
    fireEvent.click(button('Jouer'))
    expect(leave.mock.calls).toEqual([['left'], ['right']])
  })

  it('toutes vues : toucher un joueur rend sa carte, Revoir les rend toutes', () => {
    served.searches = [zoe]
    open()
    fireEvent.click(button(/zoe/))
    fireEvent.click(button('Revoir'))
    expect(review.mock.calls).toEqual([['m1'], []])
  })

  it('joueur choisi : l’adversaire trouvé ; déjà pris : un toast qui le nomme', async () => {
    Object.assign(served, { searches: [zoe], cards: [{ search: zoe, secondsLeft: 40 }] })
    open()
    const given = options.current as DeckOptions
    given.onRefused({ type: 'urn:joutio:matchmaking:opponentAlreadyFound' }, zoe)
    expect(info).toHaveBeenCalledWith(expect.stringContaining('zoe'))
    given.onFound('r1', zoe)
    expect(await screen.findByText('scène')).toBeTruthy()
  })

  it('hors connexion : rien à choisir ni à lancer', () => {
    Object.assign(served, { searches: [zoe], status: 'offline' })
    open()
    expect(button('Lancer ma recherche').hasAttribute('disabled') || button('Lancer ma recherche').getAttribute('aria-disabled') === 'true').toBe(true)
    expect(screen.queryByRole('button', { name: /zoe/ })).toBeNull()
  })
})
