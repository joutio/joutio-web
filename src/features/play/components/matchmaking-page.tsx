import {
  duelAbortOf,
  duelSidesOf,
  searchSecondsLeftOf,
  searchSecondsOf,
  useCancelRoom,
  useCreateMatchmaking,
  useCreateRoom,
  useMatchmakingScreen,
  useDuelScreen,
  useRoomScreen,
  useSearchStart,
  useSearchStop,
} from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { MagnifyingGlassIcon, RobotIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useGuest } from '@/features/me'
import { useT } from '@/lib/i18n'
import { useServerClock, useServerNow } from '@/lib/realtime'
import { selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState } from '@/ui'
import { useBotDifficulty, useBotRoomError } from '../hooks/use-play'
import { useSearchPlayers } from '../lib/search-players'
import { BotLevelSheet } from './bot-level-sheet'
import { DuelSheet } from './duel-sheet'
import { MatchmakingStage, StagePanel } from './matchmaking-stage'
import { toastError } from '@/shared/error'
import { useRevealSearch, useSearchTransition } from '../lib/search-transition'
import { useVersusTransition } from '@/features/duel'

/**
 * L'entraînement à la place de la recherche : `stop` l'arrête d'abord (`false` : un adversaire est trouvé, rien ne
 * part), puis le salon bot s'ouvre. Écran quitté entre-temps : le salon créé trop tard est fermé.
 */
function useTrainingInstead() {
  const startFromRoom = useVersusTransition((versus) => versus.startFromRoom)
  const create = useCreateRoom()
  const cancel = useCancelRoom()
  const onError = useBotRoomError()
  const difficulty = useBotDifficulty((state) => state.difficulty)
  const [starting, setStarting] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
    }
  }, [])
  return {
    /** Du choix du niveau au face-à-face : le bouton charge jusque-là. */
    isPending: starting,
    start: async (topicId: string, stop: () => Promise<boolean> = () => Promise.resolve(true)) => {
      setStarting(true)
      try {
        if (!(await stop()) || !mounted.current) return setStarting(false)
        const { roomId } = await create.mutateAsync({
          body: { topicId, type: 'BOT', difficulty },
        })
        if (mounted.current) startFromRoom(roomId, { replace: true })
        else cancel.mutate({ path: { roomId } })
      } catch (error) {
        setStarting(false)
        onError(error)
      }
    },
  }
}

/**
 * Recherche d'adversaire (`matchmaking.md`, lab `matchmaking.tsx`) : plein écran, carte en fond. L'écran vient
 * du serveur (`useMatchmakingScreen`) ; la recherche démarre une fois la page montrée (`useSearchStart`) et quitter
 * l'écran l'annule. Le décompte suit l'échéance serveur (`deadlineAt`). « S'entraîner » à tout moment, par le choix du
 * niveau ; rien ne part seul, et un adversaire trouvé referme la feuille.
 */
export function MatchmakingPage() {
  const [params] = useSearchParams()
  const roomId = params.get('room')
  return roomId ? <AbortedDuel key={roomId} roomId={roomId} /> : <Search matchmakingId={params.get('matchmaking') ?? ''} />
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
  const training = useTrainingInstead()
  // Chercher un adversaire demande un compte ; un invité garde l'entraînement.
  const guest = useGuest() !== undefined
  const [levelOpen, setLevelOpen] = useState(false)
  // Partie créée puis annulée : c'est elle qui dit pourquoi.
  const gameId = room?.state.gameId ?? null
  const duel = useDuelScreen(gameId)
  const reason = (room && (!gameId || duel.data || duel.isError)) || isError ? duelAbortOf(room?.state, duel.data?.state) : null
  const topic = room?.topic
  const opponent = room ? duelSidesOf(room, playerId)?.opponent : null
  const content =
    reason &&
    {
      ABSENT: {
        title: t('mm.abortAbsent', {
          name: opponent ? playerName(opponent.player, t) : t('topic.opponent'),
        }),
        description: t('mm.abortAbsentText'),
      },
      CANCELLED: {
        title: t('mm.abortCancelled'),
        description: t('mm.abortCancelledText'),
      },
      UNAVAILABLE: {
        title: t('mm.abortFailed'),
        description: t('mm.withdrawnText', { topic: topic?.name ?? '' }),
      },
      FAILED: {
        title: t('mm.abortFailed'),
        description: t('mm.abortFailedText'),
      },
    }[reason]
  // Sujet indisponible : rejouer dessus échouerait encore.
  const again = reason === 'UNAVAILABLE' ? undefined : topic

  return (
    <MatchmakingStage>
      {content && (
        <StagePanel>
          <EmptyState
            icon={WarningCircleIcon}
            {...content}
            action={
              <div className="grid gap-2">
                {again && (
                  <>
                    {!guest && <Button
                      full
                      size="L"
                      loading={restart.isPending}
                      onClick={() =>
                        restart.mutate(
                          { body: { topicId: again.topicId } },
                          {
                            onSuccess: (next) =>
                              void navigate(ROUTES.play(next.matchmakingId), {
                                replace: true,
                              }),
                            onError: (error) => toastError(error, t('play.matchmakingError')),
                          },
                        )
                      }
                    >
                      {t('mm.retry')}
                    </Button>}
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
        </StagePanel>
      )}
      {again && (
        <BotLevelSheet
          open={levelOpen}
          onClose={() => setLevelOpen(false)}
          topicName={again.name}
          onStart={() => {
            setLevelOpen(false)
            void training.start(again.topicId)
          }}
        />
      )}
    </MatchmakingStage>
  )
}

function Search({ matchmakingId }: { matchmakingId: string }) {
  const t = useT()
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
  const training = useTrainingInstead()
  const stop = useSearchStop(matchmakingId, search)
  const restart = useCreateMatchmaking()
  const [friendOpen, setFriendOpen] = useState(false)
  const [levelOpen, setLevelOpen] = useState(false)

  const back = useBack()

  const found = status === 'COMPLETED'
  const [lastSeconds, setLastSeconds] = useState<number | null>(null)
  // Pendant le trajet vers l'adversaire, ou le temps que l'entraînement se prépare, le décompte reste où il en était.
  const running = status === 'PREPARING' || status === 'SEARCHING'
  if (running && seconds !== lastSeconds) setLastSeconds(seconds)
  const shownSeconds = running ? seconds : lastSeconds
  // La feuille du niveau est ouverte par-dessus la recherche : un adversaire trouvé la referme.
  if (found && levelOpen) setLevelOpen(false)

  const startFromRoom = useVersusTransition((versus) => versus.startFromRoom)
  const cancelRoom = useCancelRoom()
  const cancelling = cancelRoom.isPending || cancelRoom.isSuccess
  const cancelMatch = () => {
    if (roomId)
      cancelRoom.mutate(
        { path: { roomId } },
        {
          onSuccess: back,
          onError: (error) => toastError(error, t('mm.cancelMatchFailed')),
        },
      )
  }

  const retry = (topicId: string | null) =>
    restart.mutate(
      { body: { topicId } },
      {
        onSuccess: (next) => void navigate(ROUTES.play(next.matchmakingId), { replace: true }),
        onError: (error) => toastError(error, t('play.matchmakingError')),
      },
    )

  // Ticket disparu : « Réessayer » en crée un autre ; sujet retiré : il n'y a plus rien à réessayer.
  const failure = status === 'PREPARING' ? start.failure : null
  const again = failure === 'GONE' && screen ? () => retry(topic?.topicId ?? null) : start.retry
  const retrying = failure === 'GONE' ? restart.isPending : start.retrying
  // Recherche arrêtée pour s'entraîner : elle reste à l'écran jusqu'au face-à-face.
  const searching = (running && !failure) || (status === 'CANCELLED' && training.isPending)
  const scene = searching || found

  // Recherche puis adversaire trouvé : la même carte, qui file de l'endroit où elle en est vers lui.
  return (
    <MatchmakingStage
      topic={scene ? topic : undefined}
      pins={scene ? players.pins : []}
      found={found}
      opponent={screen?.opponent}
      cancelling={cancelling}
      onCancelMatch={cancelMatch}
      // Un temps sur la carte de l'adversaire, puis le face-à-face, qui se ferme sur elle.
      onSettled={() => roomId && startFromRoom(roomId, { replace: true })}
      searching={
        scene && (
          <>
            <span className="jo-type-callout inline-flex h-11.5 items-center gap-3 rounded-jo-full bg-jo-accent px-4 font-semibold text-jo-on-accent">
              {t(shownSeconds === null ? 'mm.preparing' : 'mm.searching')}
              {shownSeconds !== null && (
                <span role="timer" className="font-mono">
                  {shownSeconds} s
                </span>
              )}
            </span>
            {/* Au-dessus de la carte qui monte, et opaques : elle passe dessous sans gêner l'appui. S'entraîner demande un sujet. */}
            {topic !== null && (
              <div className="relative z-10 w-full rounded-jo-sm bg-jo-bg">
                <Button variant="tinted" size="L" full icon={RobotIcon} loading={training.isPending} disabled={found || !topic} onClick={() => setLevelOpen(true)}>
                  {t('play.modeTraining')}
                </Button>
              </div>
            )}
            {/* Adversaire déjà apparié, carte encore en route : annuler, c'est annuler la partie. */}
            <div className="relative z-10 w-full rounded-jo-sm bg-jo-bg">
              <Button variant="tinted" tone="destructive" size="L" full loading={found && cancelling} onClick={found ? cancelMatch : back}>
                {t('mm.cancel')}
              </Button>
            </div>
          </>
        )
      }
    >
      {failure && (
        <StagePanel>
          <EmptyState
            icon={WarningCircleIcon}
            title={t('mm.startFailed')}
            description={failure === 'WITHDRAWN' ? t('mm.withdrawnText', { topic: topic?.name ?? '' }) : t('mm.startFailedText')}
            action={
              <div className="grid gap-2">
                {failure !== 'WITHDRAWN' && (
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
        </StagePanel>
      )}
      {!scene && !failure && (
        <StagePanel>
          <EmptyState
            icon={topic ? RobotIcon : MagnifyingGlassIcon}
            title={t('mm.noneTitle')}
            description={
              topic
                ? t('mm.noneText', {
                    topic: topic.name,
                    seconds: duration ?? 0,
                  })
                : t('mm.noneRandomText', { seconds: duration ?? 0 })
            }
            action={
              screen && (
                <div className="grid gap-2">
                  {topic && (
                    <Button full size="L" icon={RobotIcon} loading={training.isPending} onClick={() => setLevelOpen(true)}>
                      {t('mm.train')}
                    </Button>
                  )}
                  <Button variant={topic ? 'tinted' : 'filled'} size={topic ? 'M' : 'L'} full loading={restart.isPending} onClick={() => retry(topic?.topicId ?? null)}>
                    {t('mm.retry')}
                  </Button>
                  {topic && (
                    <Button variant="gray" tone="neutral" full onClick={() => setFriendOpen(true)}>
                      {t('mm.friend')}
                    </Button>
                  )}
                  <Button variant="plain" tone="neutral" full onClick={back}>
                    {t('play.close')}
                  </Button>
                </div>
              )
            }
            className="py-6"
          />
        </StagePanel>
      )}
      {topic && <DuelSheet open={friendOpen} onClose={() => setFriendOpen(false)} topic={topic} startStep="player" direct />}
      {topic && (
        <BotLevelSheet
          open={levelOpen}
          onClose={() => setLevelOpen(false)}
          topicName={topic.name}
          onStart={() => {
            setLevelOpen(false)
            void training.start(topic.topicId, stop)
          }}
        />
      )}
    </MatchmakingStage>
  )
}
