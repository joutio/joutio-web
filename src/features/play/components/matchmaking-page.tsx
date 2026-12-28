import { countryName } from '@joutio/client/core/geo'
import { duelAbortOf, duelSidesOf, searchSecondsLeftOf, searchSecondsOf, useCancelRoom, useCreateMatchmaking, useCreateRoom, useMatchmakingScreen, useDuelScreen, useRoomScreen, useSearchStart } from '@joutio/client/game'
import { CheckCircleIcon, RobotIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { useServerClock, useServerNow } from '@/lib/realtime'
import { selectUserId, useSessionStore } from '@/lib/session'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { Avatar, Button, cn, CountdownButton, EmptyState, MatchmakingMap, Notice, PlayerName, tokens, TopicChip } from '@/ui'
import { useAutoTrain, useBotDifficulty, useBotRoomError } from '../hooks/use-play'
import { useSearchPlayers } from '../lib/search-players'
import { BotLevelSheet } from './bot-level-sheet'
import { DuelSheet } from './duel-sheet'
import { toastError } from '@/shared/error'
import { useRevealSearch, useSearchTransition } from '../lib/search-transition'
import { useVersusTransition } from '@/features/duel'

/** La salle n'expose pas de coordonnées : l'adversaire trouvé est posé sur l'Europe. */
const FOUND_AT = { lon: 2.35, lat: 46.6 }
/** Carte de l'adversaire trouvé avant le face-à-face : le temps de la lire, et d'annuler la partie. */
const FOUND_MS = 3000
/** Annonce de l'entraînement automatique avant son lancement : le temps de la lire, et de l'annuler. */
const AUTO_TRAINING_MS = 4000

/** Panneau bas d'un état, sur toute la largeur. */
const PANEL = 'absolute inset-x-4 bottom-[calc(var(--jo-safe-bottom,0px)+16px)]'
/** Panneau des états à bouton Annuler (recherche, adversaire trouvé, entraînement) : loin du bord, et au même endroit. */
const PANEL_RAISED = 'absolute inset-x-4 bottom-[calc(var(--jo-safe-bottom,0px)+40px)]'

/** Mode de la partie, seul en haut : toutes les actions sont en bas, à portée de pouce. */
function Chrome() {
  const t = useT()
  return (
    <div className="absolute inset-x-4 top-[calc(var(--jo-safe-top,0px)+12px)] flex justify-center">
      <span className="jo-type-caption rounded-jo-full bg-jo-glass px-3 py-1 font-semibold text-jo-muted">{t('mm.ranked')}</span>
    </div>
  )
}

function Dark({ children }: { children: ReactNode }) {
  return (
    <div className="relative h-full overflow-hidden bg-jo-bg text-jo-text">
      {children}
    </div>
  )
}

/**
 * Entraînement après une recherche sans adversaire : le salon bot s'ouvre à la place de la recherche. Écran quitté
 * entre-temps (« Annuler l'entraînement ») : le salon créé trop tard est fermé.
 */
function useTrainingAfterSearch() {
  const startFromRoom = useVersusTransition((versus) => versus.startFromRoom)
  const create = useCreateRoom()
  const cancel = useCancelRoom()
  const onError = useBotRoomError()
  const difficulty = useBotDifficulty((state) => state.difficulty)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  return {
    isPending: create.isPending,
    // `mutateAsync` : les rappels de `mutate` ne sont pas joués une fois l'écran quitté.
    start: (topicId: string) =>
      void create.mutateAsync({ body: { topicId, type: 'BOT', difficulty } }).then(({ roomId }) => {
        if (mounted.current) startFromRoom(roomId, { replace: true })
        else cancel.mutate({ path: { roomId } })
      }, onError),
  }
}

/**
 * Recherche d'adversaire (`matchmaking.md`, lab `matchmaking.tsx`) : plein écran, carte en fond. L'écran vient
 * du serveur (`useMatchmakingScreen`) ; la recherche démarre une fois la page montrée (`useSearchStart`) et quitter
 * l'écran l'annule. Le décompte suit l'échéance serveur (`deadlineAt`). À l'expiration, le serveur ne bascule
 * jamais seul vers un bot : l'entraînement automatique (réglage du joueur) ou les choix.
 */
export function MatchmakingPage() {
  const [params] = useSearchParams()
  const roomId = params.get('room')
  return roomId ? <AbortedDuel roomId={roomId} /> : <Search matchmakingId={params.get('matchmaking') ?? ''} />
}

/** Retour à l'écran précédent ; sans historique (lien ouvert directement), l'accueil des sujets. */
function useBack() {
  const navigate = useNavigate()
  return () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.topics, { replace: true }))
}

/**
 * Le duel n'aura pas lieu (adversaire parti, partie annulée, préparation en échec) : la raison, puis relancer, sans
 * repasser par le salon.
 */
function AbortedDuel({ roomId }: { roomId: string }) {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack()
  const playerId = useSessionStore(selectUserId) ?? ''
  const { data: room, isError } = useRoomScreen(roomId)
  const restart = useCreateMatchmaking()
  const training = useTrainingAfterSearch()
  const [levelOpen, setLevelOpen] = useState(false)
  // Partie créée puis annulée : c'est elle qui dit pourquoi.
  const gameId = room?.state.gameId ?? null
  const duel = useDuelScreen(gameId)
  const reason = (room && (!gameId || duel.data || duel.isError)) || isError ? duelAbortOf(room?.state, duel.data?.state) : null
  const topic = room?.topic
  const opponent = room ? duelSidesOf(room, playerId)?.opponent : null
  const content = reason && {
    ABSENT: { title: t('mm.abortAbsent', { name: opponent?.player.pseudonym ?? t('topic.opponent') }), description: t('mm.abortAbsentText') },
    CANCELLED: { title: t('mm.abortCancelled'), description: t('mm.abortCancelledText') },
    UNAVAILABLE: { title: t('mm.abortFailed'), description: t('mm.withdrawnText', { topic: topic?.name ?? '' }) },
    FAILED: { title: t('mm.abortFailed'), description: t('mm.abortFailedText') },
  }[reason]
  // Sujet indisponible : rejouer dessus échouerait encore.
  const again = reason === 'UNAVAILABLE' ? undefined : topic

  return (
    <Dark>
      <MatchmakingMap pins={[]} />
      <Chrome />
      {content && (
        <div className={cn(PANEL, 'rounded-jo-xl bg-jo-surface ring-1 ring-jo-border')}>
          <EmptyState
            icon={WarningCircleIcon}
            {...content}
            action={
              <div className="grid gap-2">
                {again && (
                  <>
                    <Button
                      full
                      size="L"
                      loading={restart.isPending}
                      onClick={() =>
                        restart.mutate(
                          { body: { topicId: again.topicId } },
                          {
                            onSuccess: (next) => void navigate(ROUTES.play(next.matchmakingId), { replace: true }),
                            onError: (error) => toastError(error, t('play.matchmakingError')),
                          },
                        )
                      }
                    >
                      {t('mm.retry')}
                    </Button>
                    <Button variant="tinted" full icon={RobotIcon} loading={training.isPending} onClick={() => setLevelOpen(true)}>
                      {t('mm.train')}
                    </Button>
                  </>
                )}
                <Button variant="plain" tone="neutral" full onClick={back}>
                  {t('play.close')}
                </Button>
              </div>
            }
            className="py-6"
          />
        </div>
      )}
      {again && (
        <BotLevelSheet
          open={levelOpen}
          onClose={() => setLevelOpen(false)}
          topicName={again.name}
          onStart={() => {
            setLevelOpen(false)
            training.start(again.topicId)
          }}
        />
      )}
    </Dark>
  )
}

function Search({ matchmakingId }: { matchmakingId: string }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  useServerClock()
  const search = useMatchmakingScreen(matchmakingId)
  const { data: screen, isError } = search
  const status = screen?.state.status ?? 'PREPARING'
  const players = useSearchPlayers()
  useRevealSearch((screen !== undefined && players.loaded) || isError)
  // Volets « Défier le monde » rouverts (ou jamais fermés) : la recherche peut démarrer.
  const shown = useSearchTransition((state) => !state.running)
  const start = useSearchStart(matchmakingId, search, { shown })
  const roomId = screen?.state.roomId ?? null
  const topic = screen?.topic
  const now = useServerNow(250)
  const seconds = screen ? searchSecondsLeftOf(screen.state, now) : null
  const duration = screen ? searchSecondsOf(screen.state) : null
  const autoTrain = useAutoTrain()
  const training = useTrainingAfterSearch()
  const restart = useCreateMatchmaking()
  const [friendOpen, setFriendOpen] = useState(false)
  const [levelOpen, setLevelOpen] = useState(false)

  const opponent = screen?.opponent ?? null
  const opponentName = opponent?.player.pseudonym ?? t('topic.opponent')
  const opponentAvatar = usePlayerAvatar(opponent?.player)
  const tier = opponent?.rating == null ? undefined : tierOf(opponent.rating)
  const meta = [
    tier ? tokens.tier[tier].label : undefined,
    opponent?.rating == null ? undefined : String(opponent.rating),
    opponent?.country ? countryName(opponent.country, language) : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

  const back = useBack()

  // La carte file vers l'adversaire : il est présenté à l'arrivée, et le temps pour annuler part une fois l'épingle posée.
  // Pendant le trajet, le décompte reste où il en était.
  const found = status === 'COMPLETED'
  const [arrivedFor, setArrivedFor] = useState<string | null>(null)
  const presented = found && arrivedFor === matchmakingId
  const [pinnedFor, setPinnedFor] = useState<string | null>(null)
  const settled = presented && pinnedFor === matchmakingId
  const [lastSeconds, setLastSeconds] = useState<number | null>(null)
  if (!found && seconds !== lastSeconds) setLastSeconds(seconds)
  const shownSeconds = found ? lastSeconds : seconds

  // Adversaire posé : un temps sur sa carte, puis le face-à-face, qui se ferme sur elle. La partie annulée, il ne vient pas.
  const startFromRoom = useVersusTransition((versus) => versus.startFromRoom)
  const cancelRoom = useCancelRoom()
  const cancelling = cancelRoom.isPending || cancelRoom.isSuccess
  useEffect(() => {
    if (!settled || !roomId || cancelling) return
    const timer = window.setTimeout(() => startFromRoom(roomId, { replace: true }), FOUND_MS)
    return () => window.clearTimeout(timer)
  }, [settled, roomId, cancelling, startFromRoom])
  const cancelMatch = () => {
    if (roomId) cancelRoom.mutate({ path: { roomId } }, { onSuccess: back, onError: (error) => toastError(error, t('mm.cancelMatchFailed')) })
  }

  // Expirée, réglage activé : l'entraînement démarre seul, après son annonce.
  const train = useRef(training.start)
  useEffect(() => {
    train.current = training.start
  })
  const topicId = topic?.topicId
  useEffect(() => {
    if (status !== 'EXPIRED' || !autoTrain.enabled || !topicId) return
    const timer = window.setTimeout(() => train.current(topicId), AUTO_TRAINING_MS)
    return () => window.clearTimeout(timer)
  }, [status, autoTrain.enabled, topicId])

  const retry = (topicId: string) =>
    restart.mutate(
      { body: { topicId } },
      {
        onSuccess: (next) => void navigate(ROUTES.play(next.matchmakingId), { replace: true }),
        onError: (error) => toastError(error, t('play.matchmakingError')),
      },
    )

  if (status === 'PREPARING' && start.failure) {
    // Ticket disparu : « Réessayer » en crée un autre ; sujet retiré : il n'y a plus rien à réessayer.
    const again = start.failure === 'GONE' && topic ? () => retry(topic.topicId) : start.retry
    const retrying = start.failure === 'GONE' ? restart.isPending : start.retrying
    return (
      <Dark>
        <MatchmakingMap pins={[]} />
        <Chrome />
        <div className={cn(PANEL, 'rounded-jo-xl bg-jo-surface ring-1 ring-jo-border')}>
          <EmptyState
            icon={WarningCircleIcon}
            title={t('mm.startFailed')}
            description={start.failure === 'WITHDRAWN' ? t('mm.withdrawnText', { topic: topic?.name ?? '' }) : t('mm.startFailedText')}
            action={
              <div className="grid gap-2">
                {start.failure !== 'WITHDRAWN' && (
                  <Button full size="L" loading={retrying} onClick={again}>
                    {t('common.retry')}
                  </Button>
                )}
                <Button variant="plain" tone="neutral" full disabled={retrying} onClick={back}>
                  {t('play.close')}
                </Button>
              </div>
            }
            className="py-6"
          />
        </div>
      </Dark>
    )
  }

  if (status === 'EXPIRED' && autoTrain.enabled) {
    return (
      <Dark>
        <MatchmakingMap pins={players.pins} />
        <Chrome />
        {/* Plus haut et plus espacé (2026-11-15) : « Annuler l'entraînement » à portée de pouce, loin du bord. */}
        <div className={cn(PANEL_RAISED, 'grid gap-6')}>
          <Notice tone="training" title={t('mm.autoTitle')} message={t('mm.autoText')} />
          <CountdownButton countdown={AUTO_TRAINING_MS} variant="tinted" tone="destructive" size="L" full onClick={back}>
            {t('mm.cancelTraining')}
          </CountdownButton>
        </div>
      </Dark>
    )
  }

  if (status === 'EXPIRED' || status === 'CANCELLED') {
    return (
      <Dark>
        <MatchmakingMap pins={[]} />
        <Chrome />
        <div className={cn(PANEL, 'rounded-jo-xl bg-jo-surface ring-1 ring-jo-border')}>
          <EmptyState
            icon={RobotIcon}
            title={t('mm.noneTitle')}
            description={t('mm.noneText', { topic: topic?.name ?? '', seconds: duration ?? 0 })}
            action={
              topic && (
                <div className="grid gap-2">
                  <Button full size="L" icon={RobotIcon} loading={training.isPending} onClick={() => setLevelOpen(true)}>
                    {t('mm.train')}
                  </Button>
                  <Button variant="tinted" full loading={restart.isPending} onClick={() => retry(topic.topicId)}>
                    {t('mm.retry')}
                  </Button>
                  <Button variant="gray" tone="neutral" full onClick={() => setFriendOpen(true)}>
                    {t('mm.friend')}
                  </Button>
                  <Button variant="plain" tone="neutral" full onClick={back}>
                    {t('play.close')}
                  </Button>
                </div>
              )
            }
            className="py-6"
          />
        </div>
        {topic && <DuelSheet open={friendOpen} onClose={() => setFriendOpen(false)} topic={topic} startStep="player" direct />}
        {topic && (
          <BotLevelSheet
            open={levelOpen}
            onClose={() => setLevelOpen(false)}
            topicName={topic.name}
            onStart={() => {
              setLevelOpen(false)
              training.start(topic.topicId)
            }}
          />
        )}
      </Dark>
    )
  }

  // Recherche puis adversaire trouvé : la même carte, qui file de l'endroit où elle en est vers lui.
  return (
    <Dark>
      <MatchmakingMap
        state={found ? 'found' : 'search'}
        pins={players.pins}
        opponent={found ? { name: opponentName, src: opponentAvatar, ...FOUND_AT, label: opponent?.player.pseudonym } : undefined}
        onArrive={() => setArrivedFor(matchmakingId)}
        onPinned={() => setPinnedFor(matchmakingId)}
      />
      {!presented && <Chrome />}
      {/* Même hauteur que l'entraînement automatique (2026-11-15) : le bouton Annuler au même endroit. */}
      <div className={cn(PANEL_RAISED, 'grid justify-items-center gap-3 text-center')}>
        {topic && (
          <span className={cn('inline-flex', presented && 'jo-found-lift')}>
            <TopicChip topic={topic.name} category={topic.category} />
          </span>
        )}
        {presented ? (
          <>
            <div className="jo-found-card grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-jo-lg bg-jo-surface p-4 text-left ring-1 ring-jo-border">
              <Avatar name={opponentName} src={opponentAvatar} tier={tier} size="lg" />
              <div className="grid min-w-0">
                <span className="jo-type-caption font-semibold text-jo-correct">{t('mm.found')}</span>
                <PlayerName name={opponentName} premium={opponent?.player.premium === true} className="jo-type-headline" />
                <span className="jo-type-caption text-jo-muted">{meta}</span>
              </div>
              <CheckCircleIcon size={30} weight="fill" className="text-jo-correct" aria-hidden />
            </div>
            <div className="relative z-10 w-full rounded-jo-sm bg-jo-bg">
              <CountdownButton countdown={FOUND_MS} running={settled} variant="tinted" tone="destructive" size="L" full loading={cancelling} onClick={cancelMatch}>
                {t('mm.cancelMatch')}
              </CountdownButton>
            </div>
          </>
        ) : (
          <>
            <span className="jo-type-callout inline-flex h-11.5 items-center gap-3 rounded-jo-full bg-jo-accent px-4 font-semibold text-jo-on-accent">
              {t(shownSeconds === null ? 'mm.preparing' : 'mm.searching')}
              {shownSeconds !== null && (
                <span role="timer" className="font-mono">
                  {shownSeconds} s
                </span>
              )}
            </span>
            {/* Les deux boutons Annuler : au-dessus de la carte qui monte, et opaque : elle passe dessous sans gêner l'appui. */}
            {/* Adversaire déjà apparié, carte encore en route : annuler, c'est annuler la partie. */}
            <div className="relative z-10 w-full rounded-jo-sm bg-jo-bg">
              <Button variant="tinted" tone="destructive" size="L" full loading={found && cancelling} onClick={found ? cancelMatch : back}>
                {t('mm.cancel')}
              </Button>
            </div>
          </>
        )}
      </div>
    </Dark>
  )
}
