import type { Icon } from '@phosphor-icons/react'
import { ClockCountdownIcon, LightningIcon, LinkBreakIcon, NumberCircleTwoIcon, QuestionIcon, TimerIcon, XIcon } from '@phosphor-icons/react'
import { useNavigate, useParams } from 'react-router-dom'
import { countdownOf, useRoomScreen } from '@joutio/client/game'
import { useProfileScreen } from '@joutio/client/player'
import { useLanguageStore, useT, type MessageKey } from '@/lib/i18n'
import { useServerNow } from '@/lib/realtime'
import { returnTo, selectStatus, useSessionStore } from '@/lib/session'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import type { DuelPlayerCard } from '@joutio/client/game'
import type { TopicItem } from '@joutio/client/topics'
import { Avatar, Badge, Button, EmptyState, IconButton, ListRow, PlayerName, Screen, Skeleton, TopicCard, tokens, type TierCode } from '@/ui'
import { errorText } from '@/shared/error'

/** Conditions du duel, en `ListRow` informatives (`lancer-partie.md` § 2). */
const RULES: readonly { icon: Icon; label: MessageKey }[] = [
  { icon: TimerIcon, label: 'join.ruleRounds' },
  { icon: LightningIcon, label: 'join.ruleSpeed' },
  { icon: NumberCircleTwoIcon, label: 'join.ruleDouble' },
]

/** Colonne de 370 px au plus (face-à-face, conditions, bouton) : sur grand écran, la page garde une taille de téléphone. */
const COLUMN = 'mx-auto w-full max-w-[370px]'

type SeatProps = { name: string; src?: string; rating?: number | null; premium?: boolean; guest?: string }

/** Une place du face-à-face : avatar, nom, rang et Elo ; sans compte, une place à prendre (`guest` : son indication). */
function Seat({ name, src, rating, premium, guest }: SeatProps) {
  const language = useLanguageStore((state) => state.language)
  const tier: TierCode | undefined = rating != null ? tierOf(rating) : undefined
  return (
    <div className="grid min-w-0 justify-items-center gap-2 text-center">
      {guest ? (
        <span className="grid size-[88px] place-items-center rounded-jo-full border-2 border-dashed border-jo-border text-jo-muted">
          <QuestionIcon size={30} aria-hidden />
        </span>
      ) : (
        <Avatar name={name} src={src} tier={tier} size="xxl" />
      )}
      <PlayerName name={name} premium={premium} className={`jo-type-headline justify-center ${guest ? 'text-jo-muted' : ''}`} />
      {guest ? (
        <span className="jo-type-caption text-jo-muted">{guest}</span>
      ) : tier && rating != null ? (
        <Badge variant="tier" tier={tier}>{`${tokens.tier[tier].label} · ${rating.toLocaleString(language)}`}</Badge>
      ) : null}
    </div>
  )
}

/** Ma place du face-à-face, avec une session : mon profil (il porte mon Elo) n'est lu qu'ici. */
function MySeat() {
  const profile = useProfileScreen().data
  const src = usePlayerAvatar(profile?.player)
  if (!profile?.player) return <Skeleton shape="circle" width={88} />
  return <Seat name={profile.player.pseudonym} src={src} rating={profile.rating} premium={profile.player.premium} />
}

/** Avatar de l'hôte du salon. */
function HostSeat({ host }: { host: DuelPlayerCard }) {
  const src = usePlayerAvatar(host.player)
  return <Seat name={host.player.pseudonym} src={src} rating={host.rating} premium={host.player.premium} />
}

/** Ce que la page montre du salon ; sans session, rien n'est lu. */
type JoinView = { loading: boolean; unavailable: boolean; error?: unknown; host?: DuelPlayerCard; topic?: TopicItem; expiresAt?: string }

const GUEST_VIEW: JoinView = { loading: false, unavailable: false }

/** Session ouverte : l'aperçu du salon, lu sans y entrer. */
function SignedInJoin({ roomId }: { roomId: string }) {
  const preview = useRoomScreen(roomId)
  const room = preview.data
  return (
    <JoinContent
      roomId={roomId}
      authenticated
      view={{
        loading: preview.isPending,
        error: preview.error,
        unavailable: preview.isError || (room !== undefined && (room.state.status !== 'WAITING_PLAYERS' || room.state.gameId !== null)),
        // L'hôte est l'initiateur, premier des joueurs assis.
        host: room?.players[0],
        topic: room?.topic,
        expiresAt: room?.state.expiresAt,
      }}
    />
  )
}

/**
 * Rejoindre un salon (`lancer-partie.md` § 2, lab `rejoindre.tsx`, refonte face-à-face du 2026-11-14), ouvert par un
 * lien partagé, hors onglets : Fermer et échéance en haut, invitation, face-à-face de l'hôte et du joueur (place à
 * prendre sans session), `TopicCard` du sujet (240 px), conditions en `ListRow`, « Rejoindre le duel » en bas. Sans
 * session, la connexion ramène ici.
 */
export function JoinPage() {
  const { roomId = '' } = useParams()
  const authenticated = useSessionStore(selectStatus) === 'authenticated'
  // Sans session, rien n'est lu : la page invite à se connecter, le lien est gardé pendant la connexion.
  return authenticated ? <SignedInJoin roomId={roomId} /> : <JoinContent roomId={roomId} authenticated={false} view={GUEST_VIEW} />
}

function JoinContent({ roomId, authenticated, view: { loading, unavailable, error, host, topic, expiresAt } }: { roomId: string; authenticated: boolean; view: JoinView }) {
  const t = useT()
  const navigate = useNavigate()
  const now = useServerNow()
  const countdown = countdownOf(expiresAt, now, t)

  const close = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.home, { replace: true }))
  const closeButton = <IconButton icon={XIcon} label={t('join.close')} variant="plain" tone="neutral" onClick={close} />

  const join = () => {
    if (!authenticated) {
      returnTo.remember(ROUTES.join(roomId))
      void navigate('/welcome')
      return
    }
    void navigate(ROUTES.room(roomId), { replace: true })
  }

  if (unavailable) {
    return (
      <Screen header={<div className="flex h-[var(--jo-size-top-bar)] items-center px-2">{closeButton}</div>}>
        <EmptyState
          className="h-full"
          icon={LinkBreakIcon}
          title={t('join.unavailableTitle')}
          description={error ? errorText(error) : t('join.unavailableText')}
          action={
            <Button full onClick={() => void navigate(ROUTES.topics, { replace: true })}>
              {t('join.explore')}
            </Button>
          }
        />
      </Screen>
    )
  }

  return (
    <Screen
      header={
        <div className="flex h-[var(--jo-size-top-bar)] items-center justify-between pr-4 pl-2">
          {closeButton}
          {countdown && (
            <span className="jo-type-callout flex items-center gap-1.5 text-jo-muted">
              <ClockCountdownIcon size={16} aria-hidden />
              {t('join.expiresIn')} <span className="font-mono font-semibold text-jo-text">{countdown}</span>
            </span>
          )}
        </div>
      }
      // 370 px de bouton : la colonne plus la gouttière de 16 px de chaque côté.
      bottomBar={
        <div className="mx-auto grid w-full max-w-[402px] gap-2 px-4 pt-2 pb-2">
          <Button full icon={LightningIcon} disabled={loading} onClick={join}>
            {t(authenticated ? 'join.join' : 'join.signIn')}
          </Button>
          {!authenticated && <p className="jo-type-caption m-0 text-center text-pretty text-jo-muted">{t('join.noAccount')}</p>}
        </div>
      }
    >
      <div className="grid gap-6 px-4 pt-2 pb-6">
        <h1 className="jo-type-title-1 m-0 text-center text-balance">{host ? t('join.invitedBy', { name: host.player.pseudonym }) : t('join.invited')}</h1>
        <div className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-3 ${COLUMN}`}>
          {loading || !host ? (
            <div className="grid justify-items-center">
              <Skeleton shape="circle" width={88} />
            </div>
          ) : (
            <HostSeat host={host} />
          )}
          <span className="mt-[30px] grid size-7 place-items-center rounded-jo-full bg-jo-accent text-jo-on-accent" aria-hidden>
            <LightningIcon size={14} weight="fill" />
          </span>
          {authenticated ? <MySeat /> : <Seat name={t('join.guest')} guest={t('join.guestHint')} />}
        </div>
        {topic && (
          // Même largeur que les cartes paysage des rails de l'Accueil (240 px), centrée.
          <TopicCard
            title={topic.name}
            official={topic.official}
            category={topic.category}
            image={topic.bannerUrl ?? undefined}
            className="mx-auto max-w-[240px]"
          />
        )}
        {/* Conditions du duel : lignes informatives. */}
        <div className={`overflow-hidden rounded-jo-lg bg-jo-surface ${COLUMN}`}>
          {RULES.map(({ icon, label }, index) => (
            <ListRow key={label} icon={icon} label={t(label)} control="none" last={index === RULES.length - 1} />
          ))}
        </div>
      </div>
    </Screen>
  )
}
