import { useSessionScreen } from '@joutio/client/account'
import {
  countdownOf,
  opponentPlaceOf,
  placeOf,
  reminderState,
  roomFailureKind,
  roomRefusalOf,
  roomRefusalText,
  useCancelRoom,
  useRemindRoom,
  useRoomPresence,
  useRoomScreen,
  useRoomStart,
  type DuelPlayerCard,
  type RoomFailureKind,
  type RoomRefusal,
  type RoomScreen,
} from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { LightningIcon, ShareNetworkIcon, SmileyIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Outlet, useMatch, useNavigate, useParams } from 'react-router-dom'
import { useChat } from '@/features/chat'
import { useGuest } from '@/features/me'
import { useShare } from '@/features/share'
import { useT, type MessageKey } from '@/lib/i18n'
import { readServerNow, useServerClock, useServerNow } from '@/lib/realtime'
import { selectUserId, useSessionStore } from '@/lib/session'
import { usePlayerAvatar } from '@/shared/avatar'
import { useVersusTransition } from '@/features/duel'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { botTier, playerTier } from '@/shared/tier'
import { BottomActions, Button, CountdownButton, EmptyState, RoomPlayers, Screen, Skeleton, TopicChip, type RoomPlayer } from '@/ui'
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
  unknown: 'room.failedText',
}

/** Sans écran précédent, un joueur retrouve ses salons ; un invité n'en a pas la liste, il revient à l'Accueil. */
const useLeaveRoom = () => useBack(useGuest() ? ROUTES.home : ROUTES.socialSection('rooms'))

function Page({ bottomBar, actions, overlay, children }: { bottomBar?: ReactNode; actions?: ReactNode; overlay?: ReactNode; children: ReactNode }) {
  const t = useT()
  const back = useLeaveRoom()
  return (
    <Screen title={t('room.title')} back={t('topic.back')} onBack={back} actions={actions} bottomBar={bottomBar} overlay={overlay}>
      {children}
    </Screen>
  )
}

/** Fin du salon sans duel : fermé, expiré, échec ou introuvable. */
function Ended({ title, description }: { title: string; description: string }) {
  const t = useT()
  const back = useLeaveRoom()
  return (
    <Page>
      <EmptyState icon={WarningCircleIcon} title={title} description={description} action={<Button onClick={back}>{t('topic.back')}</Button>} />
    </Page>
  )
}

/**
 * Salon de préparation (`salon.md`, lab `salon.tsx` `RoomBody`) : un seul écran pour toute salle — partagée, défi,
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

  const chatOpen = useMatch('/rooms/:roomId/chat') !== null
  const gone = refusal === 'GONE' || (screen.error !== null && roomRefusalOf(screen.error.type) === 'GONE')
  // Plus personne à qui parler, ou la partie part : le chat se ferme, et le salon prend la suite.
  const closeChat = useBack(ROUTES.room(roomId))
  const closed = useRef(false)
  const chatOver = chatOpen && (gone || (screen.data !== undefined && !screen.data.chat))
  useEffect(() => {
    if (!chatOver) closed.current = false
    else if (!closed.current) {
      closed.current = true
      closeChat()
    }
  })
  if (gone && !closing) return <Ended title={t('room.notFoundTitle')} description={t('room.notFoundText')} />
  if (screen.data) {
    const { state } = screen.data
    if (state.status === 'FAILED') return <Ended title={t('room.failedTitle')} description={t(FAILURE_TEXT[roomFailureKind(state.failureReason)])} />
    const terminal = TERMINAL[state.status]
    if (terminal && !(closing && state.status === 'CANCELLED')) return <Ended title={t(terminal.title)} description={t(terminal.text)} />
    return <Salon key={roomId} room={screen.data} refusal={refusal} onRetry={retry} cancel={cancel} chatOpen={chatOpen} />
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
  const t = useT()
  const src = usePlayerAvatar(card?.player)
  if (!card) return { name: '' }
  return { name: playerName(card.player, t), src, tier: playerTier(card), premium: card.player.premium }
}

/** Le salon ouvert : face-à-face, puis l'arène dès que la partie existe. */
type SalonProps = { room: RoomScreen; refusal: RoomRefusal | null; onRetry: () => void; cancel: ReturnType<typeof useCancelRoom>; chatOpen: boolean }

function Salon({ room, refusal, onRetry, cancel, chatOpen }: SalonProps) {
  const t = useT()
  const navigate = useNavigate()
  const back = useLeaveRoom()
  const playerId = useSessionStore(selectUserId) ?? ''
  const self = useSessionScreen().data?.player
  const now = useServerNow()
  const start = useRoomStart(room, { serverNow: readServerNow })
  const share = useShare()
  const remind = useRemindRoom()
  const { roomId, origin, topic, players, state } = room

  // La partie est créée : `VersusIntro` se ferme sur le salon, puis l'arène le remplace (le retour ramène à l'écran
  // d'avant).
  const startVersus = useVersusTransition((versus) => versus.startFromRoom)
  const opened = useRef(false)
  useEffect(() => {
    if (chatOpen || !state.gameId || opened.current) return
    opened.current = true
    startVersus(roomId, { replace: true })
  }, [chatOpen, startVersus, roomId, state.gameId])

  const bot = origin === 'BOT'
  const waiting = state.status === 'WAITING_PLAYERS'
  const cardOf = (id: string | undefined) => players.find((card) => card.player.playerId === id)
  const mine = placeOf(state, playerId)
  const opponentPlace = opponentPlaceOf(state, playerId)
  const opponentCard = cardOf(opponentPlace?.playerId)
  const opponentName = bot ? t('topic.bot') : opponentCard ? playerName(opponentCard.player, t) : null
  // Avant d'être assis (lien partagé), le joueur se voit sous la carte de sa session.
  const meBase = useSeat(cardOf(playerId) ?? (self ? { player: self, rating: null, country: null } : undefined))
  const opponentBase = useSeat(opponentCard)
  const meSeat: RoomPlayer = { ...meBase, away: !mine?.present, status: t(mine?.present ? 'room.inRoom' : 'room.connecting') }
  const opponentSeat: RoomPlayer | undefined = bot
    ? { name: t('topic.bot'), tier: room.botDifficulty ? botTier(room.botDifficulty) : undefined, status: t('room.ready') }
    : opponentPlace
      ? { ...opponentBase, name: opponentName ?? t('topic.opponent'), away: !opponentPlace.present }
      : undefined

  const chat = useChat({
    place: { roomId },
    chat: room.chat,
    playerId,
    names: { me: meSeat.name, opponent: opponentName ?? t('topic.opponent') },
    covered: chatOpen,
    onOpen: () => void navigate(ROUTES.roomChat(roomId)),
  })

  // Relance de l'adversaire absent : disponibilité et cadence lues sur le salon.
  const reminder = reminderState(room, playerId, now)
  const reminderSeconds = reminder.cooldownEndsAt ? Math.max(0, Math.ceil((reminder.cooldownEndsAt - now) / 1000)) : 0
  const countdown = waiting ? countdownOf(state.expiresAt, now, t) : null
  const cancelLabel =
    origin === 'SHARED' ? t('room.closeRoom') : bot || origin === 'MATCHMAKING' ? t('room.cancelDuel') : t('room.cancelChallenge')
  // Le bouton attend la réponse, puis l'écran se ferme ; il reste en attente jusqu'à son départ.
  const close = () => {
    cancel.mutate({ path: { roomId } }, { onSuccess: () => back(), onError: (error) => toastError(error, t('play.closeError')) })
  }

  return (
    <Page
      actions={chat?.button}
      overlay={
        <>
          {chat?.sheet}
          <Outlet />
        </>
      }
      bottomBar={
        <BottomActions>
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
          {origin === 'SHARED' && waiting && !start.starting && (
            <Button full icon={ShareNetworkIcon} onClick={() => share({ kind: 'room', id: roomId, title: t('share.roomTitle'), text: t('share.roomText') })}>
              {t('share.roomButton')}
            </Button>
          )}
          {/* Les deux joueurs là, le bouton qui fermait le salon annule la partie qui va partir, sans changer de place. */}
          {mine &&
            (start.starting ? (
              <CountdownButton full variant="tinted" tone="destructive" countdown={start.countdown} running={start.running} loading={cancel.isPending} onClick={close}>
                {t('mm.cancelMatch')}
              </CountdownButton>
            ) : (
              <Button full variant="tinted" tone="destructive" loading={cancel.isPending} onClick={close}>
                {cancelLabel}
              </Button>
            ))}
          {start.starting ? (
            <p className="jo-type-caption m-0 text-center text-jo-muted" role="status">
              {t('room.starting')}
            </p>
          ) : countdown && (
            <p className="jo-type-caption m-0 text-center text-jo-muted">
              {t('room.expiresIn')} <span className="font-mono">{countdown}</span>
            </p>
          )}
        </BottomActions>
      }
    >
      <div className="grid grid-cols-1 gap-12 px-4 pt-2 pb-6">
        <h1 className="m-0 flex max-w-full justify-self-center">
          <TopicChip topic={topic.name} category={topic.category} official={topic.official} />
        </h1>
        <RoomPlayers me={{ ...meSeat, bubble: chat?.bubbles.me }} opponent={opponentSeat && { ...opponentSeat, bubble: chat?.bubbles.opponent }} onReady={start.onReady} />
        {chat && (
          <Button full variant="gray" tone="neutral" icon={SmileyIcon} {...chat.interact}>
            {t('chat.interact')}
          </Button>
        )}
      </div>
    </Page>
  )
}
