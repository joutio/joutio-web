import { LightningIcon, LinkBreakIcon, XIcon } from '@phosphor-icons/react'
import { useNavigate, useParams } from 'react-router-dom'
import { countdownOf, useRoomScreen, type DuelPlayerCard } from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import type { TopicItem } from '@joutio/client/topics'
import { usePlayAsGuest } from '@/features/onboarding'
import { config } from '@/lib/config'
import { useT } from '@/lib/i18n'
import { useServerNow } from '@/lib/realtime'
import { returnTo, selectStatus, useSessionStore } from '@/lib/session'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText, toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { playerTier } from '@/shared/tier'
import { Avatar, BottomActions, Button, EmptyState, BarButton, ParallaxScreen, Screen, Skeleton, TopicChip } from '@/ui'

/** L'image du sujet occupe la moitié haute : elle dit tout de suite sur quoi on joue. */
const HERO_HEIGHT = 440

/** Avatar de l'hôte du salon, sur l'image comme sur sa fiche. */
function Host({ host }: { host: DuelPlayerCard }) {
  const t = useT()
  const src = usePlayerAvatar(host.player)
  return <Avatar name={playerName(host.player, t)} src={src} tier={playerTier(host)} size="preview" />
}

/** Ce que la page montre du salon ; sans session, rien n'est lu. */
type JoinView = { loading: boolean; unavailable: boolean; error?: unknown; host?: DuelPlayerCard; topic?: TopicItem; expiresAt?: string }

const NO_SESSION: JoinView = { loading: false, unavailable: false }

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
 * Rejoindre un salon (`lancer-partie.md` § 2, lab `rejoindre.tsx`), ouvert par un lien partagé, hors onglets : l'image du sujet
 * en grand, l'hôte dessus, ce qu'il propose en une phrase et un seul bouton. Sans session, rien ne se lit du salon : l'invitation
 * seule, et l'on joue sans compte, tout de suite, ou l'on se connecte pour revenir ici.
 */
export function JoinPage() {
  const { roomId = '' } = useParams()
  const authenticated = useSessionStore(selectStatus) === 'authenticated'
  return authenticated ? <SignedInJoin roomId={roomId} /> : <JoinContent roomId={roomId} authenticated={false} view={NO_SESSION} />
}

function JoinContent({ roomId, authenticated, view: { loading, unavailable, error, host, topic, expiresAt } }: { roomId: string; authenticated: boolean; view: JoinView }) {
  const t = useT()
  const navigate = useNavigate()
  const play = usePlayAsGuest()
  const entering = play.isPending || play.isSuccess
  const now = useServerNow()
  const countdown = countdownOf(expiresAt, now, t)

  const close = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.home, { replace: true }))
  const header = (
    <div className="flex h-[var(--jo-size-top-bar)] items-center justify-end px-3">
      <BarButton icon={XIcon} label={t('join.close')} onClick={close} />
    </div>
  )

  const join = () => {
    if (authenticated) return void navigate(ROUTES.room(roomId), { replace: true })
    // La session d'un invité s'ouvre en quittant la page : elle revient droit dans le salon.
    returnTo.remember(ROUTES.room(roomId))
    play.mutate(undefined, { onError: (error) => toastError(error, t('guest.playError')) })
  }
  const signIn = () => {
    returnTo.remember(ROUTES.join(roomId))
    void navigate('/welcome')
  }

  if (unavailable) {
    return (
      <Screen header={header}>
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

  const actions = (
    // 370 px au plus : sur grand écran, une taille de téléphone.
    <BottomActions>
      <div className="mx-auto grid w-full max-w-[370px] gap-2">
        <Button full icon={LightningIcon} disabled={loading} loading={entering} onClick={join}>
          {t(authenticated ? 'join.join' : 'guest.play')}
        </Button>
        {!authenticated && (
          <>
            <Button full variant="plain" tone="neutral" disabled={entering} onClick={signIn}>
              {t('guest.haveAccount')}
            </Button>
            <p className="jo-type-caption m-0 text-center text-pretty text-jo-muted">
              {t('guest.joinLegal')}
              <a href={`${config.siteUrl}/terms`} target="_blank" rel="noreferrer" className="jo-focus rounded-jo-xs underline">
                {t('onboarding.login.terms')}
              </a>
              .
            </p>
          </>
        )}
        {countdown && (
          <p className="jo-type-caption m-0 text-center text-jo-muted">
            {t('join.expiresIn')} <span className="font-mono">{countdown}</span>
          </p>
        )}
      </div>
    </BottomActions>
  )

  if (!authenticated) {
    return (
      <Screen header={header} bottomBar={actions}>
        <EmptyState className="h-full" icon={LightningIcon} title={t('join.invited')} description={t('join.rules')} />
      </Screen>
    )
  }

  return (
    <ParallaxScreen
      heroHeight={HERO_HEIGHT}
      centered
      image={topic?.bannerUrl ?? undefined}
      eyebrow={host ? <Host host={host} /> : <Skeleton shape="circle" width={140} />}
      title={host ? playerName(host.player, t) : ''}
      premium={host?.player.premium}
      actions={<BarButton icon={XIcon} label={t('join.close')} onClick={close} />}
      intro={
        host &&
        topic && (
          <div className="grid grid-cols-1 justify-items-center gap-4 text-center">
            <p className="jo-type-title-2 m-0 text-balance">{t('join.invites')}</p>
            <TopicChip topic={topic.name} category={topic.category} official={topic.official} />
            <p className="jo-type-callout m-0 text-balance text-jo-muted">{t('join.rules')}</p>
          </div>
        )
      }
      bottomBar={actions}
    />
  )
}
