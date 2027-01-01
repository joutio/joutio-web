import { useConnectionStatus } from '@joutio/client/core'
import { countryFlag, countryName } from '@joutio/client/core/geo'
import { searchRefusalOf, searchSecondsOf, useCancelRoom, useRoomScreen, useSearchesScreen, useSeekerDeck, winRateOf, type SearchItem } from '@joutio/client/game'
import { formatNumber } from '@joutio/client/core/i18n'
import { titleLabel } from '@joutio/client/topics'
import { LightningIcon, WarningCircleIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { useVersusTransition } from '@/features/duel'
import { TopicPickerSheet } from '@/features/topics'
import { useLanguageStore, useT } from '@/lib/i18n'
import { useServerClock } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText, toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { BottomActions, Button, EmptyState, PlayerRow, RandomTopicRow, Screen, SectionHeader, SeekerCard, SwipeDeck, SwipeDeckSkeleton, TopicRow } from '@/ui'
import { useStartMatchmaking } from '../hooks/use-play'
import { MatchmakingStage } from './matchmaking-stage'

/** La carte d'un joueur qui cherche ; l'avatar se calcule par carte. */
function Seeker({ search, secondsLeft }: { search: SearchItem; secondsLeft: number }) {
  const language = useLanguageStore((state) => state.language)
  const { player, rating, country } = search.player
  const src = usePlayerAvatar(player)
  const winRate = winRateOf(search)
  const card = {
    name: player.pseudonym,
    src,
    tier: tierOf(rating ?? 0),
    rating: rating ?? 0,
    country: country ? `${countryFlag(country)} ${countryName(country, language)}` : undefined,
    title: search.title ? titleLabel(search.title, language) : undefined,
    wins:
      winRate === null
        ? '–'
        : new Intl.NumberFormat(language, {
            style: 'percent',
            maximumFractionDigits: 0,
          }).format(winRate),
    games: formatNumber(search.duels, language),
    stake: search.ratingToWin,
    seconds: secondsLeft,
    total: searchSecondsOf(search) ?? undefined,
  }
  const { topic } = search
  return topic ? (
    <SeekerCard
      {...card}
      topic={topic.name}
      category={topic.category}
      banner={topic.bannerUrl ?? undefined}
      pictogram={topic.pictogramUrl ?? undefined}
      official={topic.official}
    />
  ) : (
    <SeekerCard {...card} />
  )
}

/** Un joueur dont la carte a été passée : toucher la ligne la remet dans la pile. */
function SeenPlayer({ search, secondsLeft, last, onClick }: { search: SearchItem; secondsLeft: number; last: boolean; onClick: () => void }) {
  const t = useT()
  const { player, rating } = search.player
  const src = usePlayerAvatar(player)
  return (
    <PlayerRow
      name={player.pseudonym}
      premium={player.premium}
      src={src}
      tier={tierOf(rating ?? 0)}
      sub={search.topic?.name ?? t('ds.randomTopic')}
      trail={t('ds.seconds', { value: secondsLeft })}
      last={last}
      onClick={onClick}
    />
  )
}

/** La pile finie : plus de carte, la page elle-même. Ce qui se passe, puis de quoi continuer tout de suite. */
function AfterDeck({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <div className="grid gap-4 px-4 pt-2 pb-6">
      <div className="grid gap-1">
        <SectionHeader title={title} />
        <span className="jo-type-callout text-pretty text-jo-muted">{description}</span>
      </div>
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">{children}</div>
    </div>
  )
}

type Found = { roomId: string; search: SearchItem }

/** Le joueur choisi, avant le face-à-face : la partie s'annule encore. Au hasard, le sujet est celui que le salon a tiré. */
function FoundMatch({ roomId, search, onCancelled }: Found & { onCancelled: () => void }) {
  const t = useT()
  const room = useRoomScreen(roomId)
  const startFromRoom = useVersusTransition((versus) => versus.startFromRoom)
  const cancel = useCancelRoom()
  return (
    <MatchmakingStage
      found
      topic={search.topic ?? room.data?.topic ?? null}
      opponent={search.player}
      cancelling={cancel.isPending || cancel.isSuccess}
      onCancelMatch={() =>
        cancel.mutate(
          { path: { roomId } },
          {
            onSuccess: onCancelled,
            onError: (error) => toastError(error, t('mm.cancelMatchFailed')),
          },
        )
      }
      onSettled={() => startFromRoom(roomId, { replace: true })}
    />
  )
}

/**
 * Jouer (`jouer.md`, lab `jouer.tsx`), ouvert par l'éclair de la barre : les joueurs qui cherchent en ce moment, en cartes à
 * glisser ; à défaut, sa propre recherche. Choisir un joueur ouvre son salon : l'adversaire trouvé, puis le face-à-face.
 */
export function QuickMatchPage() {
  const t = useT()
  const back = useBack(ROUTES.home)
  useServerClock()
  const offline = useConnectionStatus() === 'offline'
  const screen = useSearchesScreen()
  const launch = useStartMatchmaking()
  const [found, setFound] = useState<Found | null>(null)
  const [picking, setPicking] = useState(false)
  const deck = useSeekerDeck(screen.data?.searches ?? [], {
    onFound: (roomId, search) => setFound({ roomId, search }),
    onRefused: (error, search) => {
      const refusal = searchRefusalOf(error.type)
      const name = search.player.player.pseudonym
      if (refusal)
        toast.info(
          t(refusal === 'TAKEN' ? 'quickMatch.taken' : 'quickMatch.over', {
            name,
          }),
        )
      else toastError(error, t('play.matchmakingError'))
    },
  })

  if (found) return <FoundMatch {...found} onCancelled={() => setFound(null)} />

  const failed = offline || (screen.isError && !screen.data)
  // Le choix est parti sans carte dessous : la pile attend sa réponse.
  const loading = !failed && (screen.isPending || (deck.choosing && deck.cards.length === 0))
  const count = failed ? 0 : deck.searching.length
  const search = (topicId: string | null) => launch.start(topicId, { intro: true, onSuccess: () => setPicking(false) })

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
    if (count > 0)
      return (
        <div className="grid grid-cols-[2fr_3fr] gap-2">
          <Button full variant="gray" tone="neutral" onClick={() => deck.review()}>
            {t('quickMatch.review')}
          </Button>
          {/* Sans icône : à deux sur la ligne, le libellé prend toute la largeur d'un petit écran. */}
          <Button full onClick={() => setPicking(true)}>
            {t('quickMatch.launch')}
          </Button>
        </div>
      )
    return (
      <Button full icon={LightningIcon} disabled={offline} onClick={() => setPicking(true)}>
        {t('quickMatch.launch')}
      </Button>
    )
  }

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
            cards={deck.cards.map((card) => ({
              key: card.search.matchmakingId,
              content: <Seeker {...card} />,
            }))}
            labels={{ left: t('quickMatch.pass'), right: t('quickMatch.play') }}
            exit={deck.exit}
            onRelease={deck.onRelease}
            onExited={deck.onExited}
          />
        </div>
      )
    if (count > 0)
      return (
        <AfterDeck title={t('quickMatch.seenTitle')} description={t('quickMatch.seenText')}>
          {deck.searching.map((card, index) => (
            <SeenPlayer key={card.search.matchmakingId} {...card} last={index === count - 1} onClick={() => deck.review(card.search.matchmakingId)} />
          ))}
        </AfterDeck>
      )
    const topics = screen.data?.topics ?? []
    return (
      <AfterDeck title={t('quickMatch.emptyTitle')} description={t('quickMatch.emptyText')}>
        <RandomTopicRow last={topics.length === 0} onClick={() => search(null)} />
        {topics.map((topic, index) => (
          <TopicRow
            key={topic.topicId}
            title={topic.name}
            official={topic.official}
            category={topic.category}
            pictogram={topic.pictogramUrl ?? undefined}
            image={topic.bannerUrl ?? undefined}
            last={index === topics.length - 1}
            onClick={() => search(topic.topicId)}
          />
        ))}
      </AfterDeck>
    )
  }

  return (
    <Screen
      title={t('quickMatch.title')}
      subtitle={count > 0 ? t(count > 1 ? 'quickMatch.many' : 'quickMatch.one', { count }) : undefined}
      back={t('nav.home')}
      onBack={back}
      compact
      bottomBar={<BottomActions>{actions()}</BottomActions>}
      overlay={
        <TopicPickerSheet
          open={picking}
          onClose={() => setPicking(false)}
          title={t('quickMatch.launch')}
          subtitle={t('quickMatch.launchText')}
          busy={launch.isPending}
          onPick={(topic) => search(topic.topicId)}
          onRandom={() => search(null)}
        />
      }
    >
      {content()}
    </Screen>
  )
}
