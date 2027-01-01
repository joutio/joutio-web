import { useConnectionStatus } from '@joutio/client/core'
import { searchRefusalOf, searchSecondsOf, useSearchesScreen, useSeekerDeck, waitingPlayersOf, type WaitingPlayer } from '@joutio/client/game'
import { LightningIcon, WarningCircleIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { PlayerSeekerCard, useMyQuickMatch } from '@/features/quick-match'
import { TopicPickerSheet } from '@/features/topics'
import { useT, type MessageKey } from '@/lib/i18n'
import { useServerClock } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText, toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { BottomActions, Button, cn, EmptyState, PlayerRow, RandomTopicRow, Screen, SectionHeader, SwipeDeck, SwipeDeckSkeleton, Switch, TopicRow } from '@/ui'
import { FoundMatch } from './found-match'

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

/** Ce que je suis, et combien attendent avec moi. */
function statusOf(ready: boolean, others: number): MessageKey {
  if (others === 0) return ready ? 'quickMatch.readyAlone' : 'quickMatch.notReady'
  if (ready) return others === 1 ? 'quickMatch.readyOne' : 'quickMatch.readyMany'
  return others === 1 ? 'quickMatch.one' : 'quickMatch.many'
}

/**
 * Jouer (`jouer.md`, lab `jouer.tsx`), ouvert par l'éclair de la barre : mon annonce en haut (mon sujet, et si je suis partant), puis ceux
 * qui attendent un adversaire, en cartes à glisser ; seul, ma propre carte. Choisir un joueur ouvre son salon : l'adversaire, puis le face-à-face.
 */
export function QuickMatchPage() {
  const t = useT()
  const back = useBack(ROUTES.home)
  useServerClock()
  const offline = useConnectionStatus() === 'offline'
  const screen = useSearchesScreen()
  const mine = useMyQuickMatch()
  const [found, setFound] = useState<{ roomId: string; player: WaitingPlayer } | null>(null)
  const [picking, setPicking] = useState(false)
  const players = useMemo(() => (screen.data ? waitingPlayersOf(screen.data) : []), [screen.data])
  const deck = useSeekerDeck(players, {
    onFound: (roomId, player) => setFound({ roomId, player }),
    onRefused: (error, { seeker }) => {
      const refusal = searchRefusalOf(error.type)
      if (refusal) toast.info(t(refusal === 'TAKEN' ? 'quickMatch.taken' : 'quickMatch.over', { name: seeker.player.player.pseudonym }))
      else toastError(error, t('play.matchmakingError'))
    },
  })

  if (found) return <FoundMatch roomId={found.roomId} opponent={found.player.seeker.player} topic={found.player.topic} replace onCancelled={() => setFound(null)} />

  const failed = offline || (screen.isError && !screen.data)
  // Le choix est parti sans carte dessous : la pile attend sa réponse.
  const loading = !failed && (screen.isPending || !mine.known || (deck.choosing && deck.cards.length === 0))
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
      <div className="flex h-full flex-col items-center justify-center gap-3 px-4 pt-2 pb-4">
        {mine.card && (
          <div className={cn('jo-transition min-h-0 w-full max-w-[392px] flex-[0_1_432px]', !mine.ready && 'opacity-40')}>
            <PlayerSeekerCard seeker={mine.card} topic={mine.topic} />
          </div>
        )}
        <span className="jo-type-callout text-center text-pretty text-jo-muted">{t(mine.ready ? 'quickMatch.mine' : 'quickMatch.mineOff')}</span>
      </div>
    )
  }

  const row = { last: true, className: 'min-w-0 flex-1', onClick: () => setPicking(true) }
  return (
    <Screen
      title={t('quickMatch.title')}
      subtitle={loading || failed ? undefined : t(statusOf(mine.ready, others), { count: others })}
      back={t('nav.home')}
      onBack={back}
      compact
      sticky={
        <div className="px-4 py-2">
          <div className="flex items-center overflow-hidden rounded-jo-lg bg-jo-surface pr-4">
            {mine.topic ? (
              <TopicRow
                {...row}
                title={mine.topic.name}
                category={mine.topic.category}
                official={mine.topic.official}
                pictogram={mine.topic.pictogramUrl ?? undefined}
                image={mine.topic.bannerUrl ?? undefined}
                sub={t('quickMatch.topicText')}
              />
            ) : (
              <RandomTopicRow {...row} sub={t('quickMatch.randomText')} />
            )}
            <Switch checked={mine.ready} onChange={mine.setReady} loading={mine.pending} disabled={offline || !mine.known} label={t('quickMatch.ready')} />
          </div>
        </div>
      }
      bottomBar={buttons ? <BottomActions>{buttons}</BottomActions> : undefined}
      overlay={
        <TopicPickerSheet
          open={picking}
          onClose={() => setPicking(false)}
          title={t('quickMatch.pickTitle')}
          subtitle={t('quickMatch.pickText')}
          onPick={(topic) => {
            mine.setTopic(topic)
            setPicking(false)
          }}
          onRandom={() => {
            mine.setTopic(null)
            setPicking(false)
          }}
        />
      }
    >
      {content()}
    </Screen>
  )
}
