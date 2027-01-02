import { useConnectionStatus } from '@joutio/client/core'
import { searchRefusalOf, searchSecondsOf, useSearchesScreen, useSeekerDeck, waitingPlayersOf, type WaitingPlayer } from '@joutio/client/game'
import { presentText, useQuickMatch, useQuickMatchPresence, type QuickMatchFound } from '@joutio/client/home'
import type { PlayerCard } from '@joutio/client/player'
import { LightningIcon, WarningCircleIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Outlet, useMatch } from 'react-router-dom'
import { PlayerSeekerCard } from '@/features/quick-match'
import { TopicPickerSheet } from '@/features/topics'
import { useT } from '@/lib/i18n'
import { useServerClock } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText, toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { BottomActions, Button, EmptyState, PlayerRow, Screen, SectionHeader, SwipeDeck, SwipeDeckSkeleton } from '@/ui'
import { useChallengePlayer, useCreatePrivateRoom } from '../hooks/use-play'
import { FoundMatch } from './found-match'
import { QuickMatchEmpty } from './quick-match-empty'
import { QuickMatchControls } from './quick-match-settings'

/** Un joueur dont la carte a été passée : toucher la ligne la remet dans la pile. */
function SeenPlayer({ player: waiting, secondsLeft, last, onClick }: { player: WaitingPlayer; secondsLeft: number | null; last: boolean; onClick: () => void }) {
  const t = useT()
  const { player, rating } = waiting.seeker.player
  const src = usePlayerAvatar(player)
  return (
    <PlayerRow
      name={player.pseudonym}
      premium={player.premium}
      src={src}
      tier={tierOf(rating ?? 0)}
      sub={waiting.topic?.name ?? t('ds.randomTopic')}
      trail={secondsLeft === null ? undefined : t('ds.seconds', { value: secondsLeft })}
      last={last}
      onClick={onClick}
    />
  )
}

const GESTURES = ['pointerdown', 'keydown', 'wheel'] as const

/** Chaque geste du joueur : sans aucun, il n'est plus devant l'écran. */
function onTouch(listener: () => void) {
  GESTURES.forEach((gesture) => window.addEventListener(gesture, listener, { capture: true, passive: true }))
  return () => GESTURES.forEach((gesture) => window.removeEventListener(gesture, listener, { capture: true }))
}

/** L'adversaire, choisi ici ou venu lui-même (`chosen`). */
type Found = QuickMatchFound & { chosen: boolean }

/**
 * Jouer (`jouer.md`, lab `jouer.tsx`), l'écran de l'éclair, un lieu de rencontre : qui l'ouvre voit les autres et en est vu, qui en sort ne
 * l'est plus. Les joueurs en cartes à glisser ; personne, de quoi en faire venir. Choisir un joueur, ou être choisi, montre l'adversaire ici, puis le face-à-face.
 */
export function QuickMatchPage() {
  const t = useT()
  const back = useBack(ROUTES.home)
  useServerClock()
  const offline = useConnectionStatus() === 'offline'
  const screen = useSearchesScreen()
  const known = useQuickMatch() !== undefined
  const [found, setFound] = useState<Found | null>(null)
  const pageOpen = useMatch(ROUTES.quickMatchPresence) !== null
  const closePage = useBack(ROUTES.quickMatch)
  useQuickMatchPresence({
    present: found === null,
    onTouch,
    onFound: (match) => {
      if (pageOpen) closePage()
      setFound({ ...match, chosen: true })
    },
  })
  const room = useCreatePrivateRoom()
  const [inviting, setInviting] = useState(false)
  const challenge = useChallengePlayer()
  const [challenged, setChallenged] = useState<PlayerCard | null>(null)
  const [challengeOpen, setChallengeOpen] = useState(false)
  const players = useMemo(() => (screen.data ? waitingPlayersOf(screen.data) : []), [screen.data])
  const deck = useSeekerDeck(players, {
    present: found === null,
    onFound: (roomId, player) => setFound({ roomId, topic: player.topic, opponent: player.seeker.player, chosen: false }),
    onRefused: (error, { seeker }) => {
      const refusal = searchRefusalOf(error.type)
      if (refusal) toast.info(t(refusal === 'TAKEN' ? 'quickMatch.taken' : 'quickMatch.over', { name: seeker.player.player.pseudonym }))
      else toastError(error, t('play.matchmakingError'))
    },
  })

  if (found) {
    const { chosen, ...match } = found
    return <FoundMatch {...match} announce={chosen ? t('quickMatch.chosen', { name: match.opponent.player.pseudonym }) : undefined} onCancelled={() => setFound(null)} />
  }

  const failed = offline || (screen.isError && !screen.data)
  // Le choix est parti sans carte dessous : la pile attend sa réponse.
  const loading = !failed && (screen.isPending || !known || (deck.choosing && deck.cards.length === 0))
  const others = failed ? 0 : deck.waiting.length

  const actions = () => {
    if (!failed && (loading || deck.cards.length > 0))
      return (
        <div className="grid grid-cols-2 gap-2">
          <Button full variant="gray" tone="neutral" disabled={loading || deck.choosing} onClick={() => deck.leave('left')}>
            {t('quickMatch.pass')}
          </Button>
          <Button full icon={LightningIcon} disabled={loading} loading={deck.choosing} onClick={() => deck.leave('right')}>
            {t('quickMatch.play')}
          </Button>
        </div>
      )
    return (
      others > 0 && (
        <Button full variant="gray" tone="neutral" onClick={() => deck.review()}>
          {t('quickMatch.review')}
        </Button>
      )
    )
  }
  const buttons = actions()

  const content = () => {
    if (offline) return <EmptyState className="h-full" icon={WifiSlashIcon} title={t('quickMatch.offlineTitle')} description={t('quickMatch.offlineText')} />
    if (failed)
      return (
        <EmptyState
          className="h-full"
          icon={WarningCircleIcon}
          title={t('quickMatch.errorTitle')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (loading) return <SwipeDeckSkeleton className="h-full" />
    if (deck.cards.length > 0)
      return (
        // Un seul choix à la fois : la carte suivante se voit, mais ne se glisse pas avant la réponse.
        <div className="h-full" inert={deck.choosing}>
          <SwipeDeck
            className="h-full"
            cards={deck.cards.map(({ player, secondsLeft }) => ({
              key: player.key,
              content: <PlayerSeekerCard seeker={player.seeker} topic={player.topic} secondsLeft={secondsLeft} total={searchSecondsOf(player) ?? undefined} />,
            }))}
            labels={{ left: t('quickMatch.pass'), right: t('quickMatch.play') }}
            exit={deck.exit}
            onRelease={deck.onRelease}
            onExited={deck.onExited}
          />
        </div>
      )
    if (others > 0)
      return (
        // La pile finie : plus de carte, la page elle-même.
        <div className="grid gap-4 px-4 pt-2 pb-6">
          <div className="grid gap-1">
            <SectionHeader title={t('quickMatch.seenTitle')} />
            <span className="jo-type-callout text-pretty text-jo-muted">{t('quickMatch.seenText')}</span>
          </div>
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            {deck.waiting.map(({ player, secondsLeft }, index) => (
              <SeenPlayer key={player.key} player={player} secondsLeft={secondsLeft} last={index === deck.waiting.length - 1} onClick={() => deck.review(player.key)} />
            ))}
          </div>
        </div>
      )
    return (
      <QuickMatchEmpty
        onInvite={() => setInviting(true)}
        onChallenge={(player) => {
          setChallenged(player)
          setChallengeOpen(true)
        }}
      />
    )
  }

  return (
    <Screen
      title={t('quickMatch.title')}
      subtitle={loading || failed ? undefined : presentText(others, t)}
      back={t('nav.home')}
      onBack={back}
      compact
      sticky={failed ? undefined : <QuickMatchControls loading={loading} />}
      bottomBar={buttons ? <BottomActions>{buttons}</BottomActions> : undefined}
      overlay={
        <>
          <TopicPickerSheet
            open={inviting}
            onClose={() => setInviting(false)}
            title={t('challenges.createRoom')}
            busy={room.isPending}
            onPick={(topic) => {
              const close = () => setInviting(false)
              room.start(topic.topicId, { onSuccess: close, onLeave: close })
            }}
          />
          <TopicPickerSheet
            open={challengeOpen}
            onClose={() => setChallengeOpen(false)}
            title={t('player.challengeTitle', { name: challenged?.pseudonym ?? '' })}
            subtitle={t('player.pickTopic')}
            busy={challenge.isPending}
            onPick={(topic) => {
              const close = () => setChallengeOpen(false)
              if (challenged) challenge.start({ topic, opponent: challenged }, { onSuccess: close, onLeave: close })
            }}
          />
          <Outlet />
        </>
      }
    >
      {content()}
    </Screen>
  )
}
