import { countryName } from '@joutio/client/core/geo'
import { useCancelRoom, useCreateRoom, useMatchmakingScreen, useRoomScreen, useStartMatchmaking } from '@joutio/client/game'
import { CheckCircleIcon, RobotIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { readServerNow, useServerClock } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { toast } from '@/shared/toast'
import { Avatar, Button, cn, EmptyState, MatchmakingMap, Notice, PlayerName, tokens, TopicChip } from '@/ui'
import { useAutoTrain, useBotDifficulty, useBotRoomError } from '../hooks/use-play'
import { useSearchPlayers } from '../lib/search-players'
import { BotLevelSheet } from './bot-level-sheet'
import { DuelSheet } from './duel-sheet'
import { toastError } from '@/shared/error'
import { useRevealSearch } from '../lib/search-transition'

/** La salle n'expose pas de coordonnées : l'adversaire trouvé est posé sur l'Europe. */
const FOUND_AT = { lon: 2.35, lat: 46.6 }
/** Carte de l'adversaire trouvé avant la salle. */
const FOUND_MS = 1200

/** Panneau bas d'un état, sur toute la largeur. */
const PANEL = 'absolute inset-x-4 bottom-[calc(var(--jo-safe-bottom,0px)+16px)]'
/** Panneau de la recherche et de l'entraînement automatique, plus haut : leur bouton Annuler reste loin du bord, au même endroit. */
const PANEL_RAISED = 'absolute inset-x-4 bottom-[calc(var(--jo-safe-bottom,0px)+40px)]'

function useSecondsLeft(deadlineAt: string | null) {
  const [now, setNow] = useState(readServerNow)
  useEffect(() => {
    const timer = window.setInterval(() => setNow(readServerNow()), 250)
    return () => window.clearInterval(timer)
  }, [])
  return deadlineAt ? Math.max(0, Math.ceil((Date.parse(deadlineAt) - now) / 1000)) : null
}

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
  const navigate = useNavigate()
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
    start: (topicId: string) =>
      create.mutate(
        { body: { topicId, type: 'BOT', difficulty } },
        {
          onSuccess: ({ roomId }) => {
            if (mounted.current) void navigate(ROUTES.room(roomId), { replace: true })
            else cancel.mutate({ path: { roomId } })
          },
          onError,
        },
      ),
  }
}

/**
 * Recherche d'adversaire (`matchmaking.md`, lab `matchmaking.tsx`) : plein écran, carte en fond. L'écran vient
 * du BFF (`useMatchmakingScreen`) ; quitter l'écran annule la
 * recherche. Le décompte suit l'échéance serveur (`deadlineAt`). À l'expiration, le serveur ne bascule
 * jamais seul vers un bot : l'entraînement automatique (réglage du joueur) ou les choix.
 */
/** Lit le salon pendant « Adversaire trouvé » : sa page s'ouvre remplie, les avatars ont leur place d'arrivée. */
function PreloadRoom({ roomId }: { roomId: string }) {
  useRoomScreen(roomId)
  return null
}

export function MatchmakingPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const matchmakingId = params.get('matchmaking') ?? ''
  useServerClock()
  const { data: screen, isError } = useMatchmakingScreen(matchmakingId)
  const status = screen?.state.status ?? 'SEARCHING'
  useRevealSearch(screen !== undefined || isError)
  const roomId = screen?.state.roomId ?? null
  const topic = screen?.topic
  const seconds = useSecondsLeft(screen?.state.deadlineAt ?? null)
  const autoTrain = useAutoTrain()
  const searchPlayers = useSearchPlayers()
  const training = useTrainingAfterSearch()
  const restart = useStartMatchmaking()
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
    t('mm.starting'),
  ]
    .filter(Boolean)
    .join(' · ')

  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.topics, { replace: true }))

  // Adversaire trouvé : un temps sur sa carte, puis le salon prépare le duel.
  useEffect(() => {
    if (status !== 'COMPLETED' || !roomId) return
    const timer = window.setTimeout(() => void navigate(ROUTES.room(roomId), { replace: true, viewTransition: true }), FOUND_MS)
    return () => window.clearTimeout(timer)
  }, [status, roomId, navigate])

  // Expirée, réglage activé : l'entraînement démarre seul, une fois.
  const autoTrained = useRef(false)
  useEffect(() => {
    if (status !== 'EXPIRED' || !autoTrain.enabled || !topic || autoTrained.current) return
    autoTrained.current = true
    training.start(topic.topicId)
  }, [status, autoTrain.enabled, topic, training])

  // Échec de la recherche : retour, avec son message.
  const failed = useRef(false)
  useEffect(() => {
    if (status !== 'FAILED' || failed.current) return
    failed.current = true
    toast.error(t('mm.failed'), t('mm.failedText'))
    back()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status])

  const retry = (topicId: string) =>
    restart.mutate(
      { body: { topicId } },
      {
        onSuccess: (next) => void navigate(ROUTES.play(next.matchmakingId), { replace: true }),
        onError: (error) => toastError(error, t('play.matchmakingError')),
      },
    )

  if (status === 'COMPLETED') {
    return (
      <Dark>
        {roomId && <PreloadRoom roomId={roomId} />}
        <MatchmakingMap state="found" opponent={{ name: opponentName, src: opponentAvatar, ...FOUND_AT, label: opponent?.player.pseudonym }} />
        <div className={cn(PANEL, 'grid justify-items-center gap-3')}>
          {topic && <TopicChip topic={topic.name} category={topic.category} />}
          <div className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-jo-lg bg-jo-surface p-4 ring-1 ring-jo-border">
            <span data-flight-from="opponent" className="flex">
              <Avatar name={opponentName} src={opponentAvatar} tier={tier} size="lg" />
            </span>
            <div className="grid min-w-0">
              <span className="jo-type-caption font-semibold text-jo-correct">{t('mm.found')}</span>
              <PlayerName name={opponentName} premium={opponent?.player.premium === true} className="jo-type-headline" />
              <span className="jo-type-caption text-jo-muted">{meta}</span>
            </div>
            <CheckCircleIcon size={30} weight="fill" className="text-jo-correct" aria-hidden />
          </div>
        </div>
      </Dark>
    )
  }

  if (status === 'EXPIRED' && autoTrain.enabled) {
    return (
      <Dark>
        <MatchmakingMap pins={searchPlayers} />
        <Chrome />
        {/* Plus haut et plus espacé (2026-11-15) : « Annuler l'entraînement » à portée de pouce, loin du bord. */}
        <div className={cn(PANEL_RAISED, 'grid gap-6')}>
          <Notice tone="training" title={t('mm.autoTitle')} message={t('mm.autoText')} />
          <Button variant="tinted" tone="destructive" size="L" full onClick={back}>
            {t('mm.cancelTraining')}
          </Button>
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
            description={t('mm.noneText', { topic: topic?.name ?? '' })}
            action={
              topic && (
                <div className="grid gap-2">
                  <Button full size="L" icon={RobotIcon} loading={training.isPending} onClick={() => setLevelOpen(true)}>
                    {t('mm.train')}
                  </Button>
                  <div className="grid grid-cols-2 gap-2">
                    <Button variant="tinted" full loading={restart.isPending} onClick={() => retry(topic.topicId)}>
                      {t('mm.retry')}
                    </Button>
                    <Button variant="gray" tone="neutral" full onClick={() => setFriendOpen(true)}>
                      {t('mm.friend')}
                    </Button>
                  </div>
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

  return (
    <Dark>
      <MatchmakingMap pins={searchPlayers} />
      <Chrome />
      {/* Même hauteur que l'entraînement automatique (2026-11-15) : « Annuler la recherche » au même endroit. */}
      <div className={cn(PANEL_RAISED, 'grid justify-items-center gap-3 text-center')}>
        {topic && <TopicChip topic={topic.name} category={topic.category} />}
        <span className="jo-type-callout inline-flex h-10 items-center gap-3 rounded-jo-full bg-jo-accent px-4 font-semibold text-jo-on-accent">
          {t('mm.searching')}
          {seconds !== null && (
            <span role="timer" className="font-mono">
              {seconds} s
            </span>
          )}
        </span>
        <Button variant="tinted" tone="destructive" size="L" full onClick={back}>
          {t('mm.cancel')}
        </Button>
      </div>
    </Dark>
  )
}
