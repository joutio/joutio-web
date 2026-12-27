import { useSessionScreen } from '@joutio/client/account'
import {
  countdownOf,
  isInitiator,
  opponentPlaceOf,
  placeOf,
  PREPARATION_STEPS,
  preparationComplete,
  preparationStep,
  reminderState,
  roomFailureKind,
  roomRefusalOf,
  roomRefusalText,
  useCancelRoom,
  useRemindRoom,
  useRoomPresence,
  useRoomScreen,
  waitingDetail,
  type DuelPlayerCard,
  type RoomFailureKind,
  type RoomRefusal,
  type RoomScreen,
} from '@joutio/client/game'
import { LightningIcon, RobotIcon, ShareNetworkIcon, SwordIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useShare } from '@/features/share'
import { useT, type MessageKey } from '@/lib/i18n'
import { useServerClock, useServerNow } from '@/lib/realtime'
import { selectUserId, useSessionStore } from '@/lib/session'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { botTier, tierOf } from '@/shared/tier'
import { Button, EmptyState, Pill, PreparationSteps, RoomPlayers, Screen, Skeleton, TopicChip, type RoomPlayer } from '@/ui'
import { toastError } from '@/shared/error'
import { errorText } from '@/shared/error'

type RoomStatus = RoomScreen['state']['status']

const TERMINAL: Partial<Record<RoomStatus, { title: MessageKey; text: MessageKey }>> = {
  CANCELLED: { title: 'room.cancelledTitle', text: 'room.cancelledText' },
  EXPIRED: { title: 'room.expiredTitle', text: 'room.expiredText' },
}

/** Explication d'un échec selon le motif serveur (`ROOM_FAILED.reason`) ; repli générique. */
const FAILURE_TEXT: Record<RoomFailureKind, MessageKey> = {
  language: 'room.failedLanguageText',
  topic: 'room.failedTopicText',
  timeout: 'room.failedTimeoutText',
  unknown: 'room.failedText',
}

/** Retour du salon : l'écran d'avant, sinon les Défis. */
function useBack() {
  const navigate = useNavigate()
  return () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.challenges, { replace: true }))
}

function Page({ bottomBar, children }: { bottomBar?: ReactNode; children: ReactNode }) {
  const t = useT()
  const back = useBack()
  return (
    <Screen title={t('room.title')} back={t('topic.back')} onBack={back} bottomBar={bottomBar}>
      {children}
    </Screen>
  )
}

/** Fin du salon sans duel : fermé, expiré, échec ou introuvable. */
function Ended({ title, description }: { title: string; description: string }) {
  const t = useT()
  const back = useBack()
  return (
    <Page>
      <EmptyState className="pt-24" icon={WarningCircleIcon} title={title} description={description} action={<Button onClick={back}>{t('topic.back')}</Button>} />
    </Page>
  )
}

/**
 * Salon de préparation (`defis.md` § 2, lab `defis.tsx` `RoomBody`) : un seul écran pour toute salle — partagée, défi,
 * revanche, appariement, bot. L'écran vient du serveur (`useRoomScreen`) ; le joueur est dans le salon tant que la page
 * est ouverte (`useRoomPresence`).
 */
export function RoomPage() {
  const { roomId = '' } = useParams()
  const t = useT()
  const screen = useRoomScreen(roomId)
  const { refusal, retry } = useRoomPresence(roomId)
  // Portée par la page : le salon annulé se relit avant le départ, la commande doit survivre à cette relecture.
  const cancel = useCancelRoom()
  const closing = cancel.isPending || cancel.isSuccess
  useServerClock()

  const gone = refusal === 'GONE' || (screen.error !== null && roomRefusalOf(screen.error.type) === 'GONE')
  if (gone && !closing) return <Ended title={t('room.notFoundTitle')} description={t('room.notFoundText')} />
  if (screen.data) {
    const { state } = screen.data
    if (state.status === 'FAILED') return <Ended title={t('room.failedTitle')} description={t(FAILURE_TEXT[roomFailureKind(state.failureReason)])} />
    const terminal = TERMINAL[state.status]
    if (terminal && !(closing && state.status === 'CANCELLED')) return <Ended title={t(terminal.title)} description={t(terminal.text)} />
    return <Salon key={roomId} room={screen.data} refusal={refusal} onRetry={retry} cancel={cancel} />
  }
  return (
    <Page>
      {screen.isError ? (
        <EmptyState
          className="pt-24"
          icon={WarningCircleIcon}
          title={t('room.presenceError')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 px-4 pt-2 pb-6" aria-label={t('common.loading')}>
          <Skeleton width={160} className="justify-self-center" />
          <Skeleton shape="card" className="h-40" />
          <Skeleton shape="card" className="h-48" />
        </div>
      )}
    </Page>
  )
}

/** Le siège d'un joueur : pseudonyme, avatar, palier de son Elo, Premium. */
function useSeat(card: DuelPlayerCard | undefined): RoomPlayer {
  const src = usePlayerAvatar(card?.player)
  if (!card) return { name: '' }
  return { name: card.player.pseudonym, src, tier: card.rating === null ? undefined : tierOf(card.rating), premium: card.player.premium }
}

/** Le salon ouvert : face-à-face, étapes de préparation, puis l'arène dès que la partie existe. */
function Salon({ room, refusal, onRetry, cancel }: { room: RoomScreen; refusal: RoomRefusal | null; onRetry: () => void; cancel: ReturnType<typeof useCancelRoom> }) {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack()
  const playerId = useSessionStore(selectUserId) ?? ''
  const self = useSessionScreen().data?.player
  const now = useServerNow()
  const share = useShare()
  const remind = useRemindRoom()
  const { roomId, origin, topic, players, state } = room

  // La partie est créée : l'arène remplace le salon (le retour ramène à l'écran d'avant).
  const opened = useRef(false)
  useEffect(() => {
    if (!state.gameId || opened.current) return
    opened.current = true
    void navigate(ROUTES.game(state.gameId), { replace: true })
  }, [navigate, state.gameId])

  const bot = origin === 'BOT'
  const waiting = state.status === 'WAITING_PLAYERS'
  const cardOf = (id: string | undefined) => players.find((card) => card.player.playerId === id)
  const mine = placeOf(state, playerId)
  const opponentPlace = opponentPlaceOf(state, playerId)
  const opponentCard = cardOf(opponentPlace?.playerId)
  const opponentName = bot ? t('topic.bot') : (opponentCard?.player.pseudonym ?? null)
  // Avant d'être assis (lien partagé), le joueur se voit sous la carte de sa session.
  const meBase = useSeat(cardOf(playerId) ?? (self ? { player: self, rating: null, country: null } : undefined))
  const opponentBase = useSeat(opponentCard)
  const meSeat: RoomPlayer = { ...meBase, away: !mine?.present, status: t(mine?.present ? 'room.inRoom' : 'room.connecting') }
  const opponentSeat: RoomPlayer | undefined = bot
    ? { name: t('topic.bot'), tier: room.botDifficulty ? botTier(room.botDifficulty) : undefined, status: t('room.ready') }
    : opponentPlace
      ? { ...opponentBase, name: opponentName ?? t('topic.opponent'), away: !opponentPlace.present }
      : undefined

  // Relance de l'adversaire absent : disponibilité et cadence lues sur le salon.
  const reminder = reminderState(room, playerId, now)
  const reminderSeconds = reminder.cooldownEndsAt ? Math.max(0, Math.ceil((reminder.cooldownEndsAt - now) / 1000)) : 0
  const countdown = waiting ? countdownOf(state.expiresAt, now, t) : null
  const kind = bot
    ? { pill: { icon: RobotIcon, label: t('room.training') }, cancel: t('room.cancelDuel') }
    : origin === 'SHARED'
      ? { pill: null, cancel: t('room.closeRoom') }
      : origin === 'MATCHMAKING'
        ? { pill: { icon: SwordIcon, label: t('mm.ranked') }, cancel: t('room.cancelDuel') }
        : { pill: { icon: SwordIcon, label: t('room.challenge') }, cancel: t('room.cancelChallenge') }
  // Le bouton attend la réponse, puis l'écran se ferme ; il reste en attente jusqu'à son départ.
  const close = () => {
    cancel.mutate({ path: { roomId } }, { onSuccess: () => back(), onError: (error) => toastError(error, t('play.closeError')) })
  }

  return (
    <Page
      bottomBar={
        <div className="grid gap-2 p-4">
          {refusal && (
            <div className="grid gap-2">
              <p className="jo-type-caption m-0 text-center text-jo-muted">{roomRefusalText(refusal, t)}</p>
              <Button full variant="gray" tone="neutral" onClick={onRetry}>
                {t('common.retry')}
              </Button>
            </div>
          )}
          {(reminder.available || remind.isPending || reminderSeconds > 0) && (
            <Button
              full
              icon={LightningIcon}
              loading={remind.isPending}
              disabled={!reminder.available}
              onClick={() => remind.mutate({ path: { roomId } }, { onError: (error) => toastError(error, t('play.wizzError')) })}
            >
              {reminderSeconds > 0 ? t('room.wizzIn', { seconds: reminderSeconds }) : t('room.wizz', { name: opponentName ?? t('topic.opponent') })}
            </Button>
          )}
          {origin === 'SHARED' && waiting && (
            <Button full icon={ShareNetworkIcon} onClick={() => share({ kind: 'room', id: roomId, title: t('share.roomTitle'), text: t('share.roomText') })}>
              {t('share.roomButton')}
            </Button>
          )}
          {isInitiator(state, playerId) && (
            <Button full variant="tinted" tone="destructive" loading={cancel.isPending} onClick={close}>
              {kind.cancel}
            </Button>
          )}
        </div>
      }
    >
      <div className="grid gap-6 px-4 pt-2 pb-6">
        <div className="grid justify-items-center gap-2 text-center">
          {/* Un salon partagé ne redit pas son titre : seule une autre origine s'annonce. */}
          {kind.pill && <Pill icon={kind.pill.icon}>{kind.pill.label}</Pill>}
          <h1 className="m-0 flex max-w-full">
            <TopicChip topic={topic.name} category={topic.category} />
          </h1>
          {countdown && (
            <span className="jo-type-callout text-jo-muted">
              {t('room.expiresIn')} <span className="font-mono">{countdown}</span>
            </span>
          )}
        </div>
        <RoomPlayers me={meSeat} opponent={opponentSeat} />
        <PreparationSteps
          steps={PREPARATION_STEPS.map((key) => ({ id: key, label: t(key) }))}
          current={preparationStep(state.status)}
          detail={waiting ? waitingDetail(state, playerId, opponentName, t) : undefined}
          engaged={!waiting}
          complete={preparationComplete(state.status)}
        />
      </div>
    </Page>
  )
}
