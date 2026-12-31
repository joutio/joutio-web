import { useSessionScreen } from '@joutio/client/account'
import { countryFlag, countryName } from '@joutio/client/core/geo'
import { CheckIcon, DotsThreeIcon, FlagIcon, LightningIcon, ProhibitIcon, ShieldCheckIcon, SwordIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useBlockPlayer, useConfirmBlock } from '@/features/block'
import { presenceLine, useFollowPlayer, usePlayerScreen, useUnfollowPlayer } from '@joutio/client/player'
import { GameGroups } from '@/features/history'
import { usePlayerIdentity } from '@/features/me'
import { useChallengePlayer } from '@/features/play'
import { titleLabel } from '@/features/profile'
import { TabNav } from '@/features/shell'
import { formatNumber } from '@/features/topic'
import { TopicPickerSheet } from '@/features/topics'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { finishedMatches } from '@/shared/match'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  BarButton,
  Menu,
  OutcomeBar,
  ParallaxScreen,
  Pill,
  SectionHeader,
  Skeleton,
  Stat,
  TitleRibbon,
  tokens,
  ListRow,
} from '@/ui'
import { useConfirmUnfollow } from '../hooks/use-confirm-unfollow'
import { errorText, toastError } from '@/shared/error'

/** Bannière de 336 px, comme le Profil (`fiche-joueur.md`). */
const HERO_HEIGHT = 336

/**
 * Fiche joueur (`design/specs/screens/fiche-joueur.md`, lab `/screens/fiche-joueur?view=compact`) : bannière en
 * parallaxe, avatar, titre porté, rang, pays, présence, puis Défier (65 %) et Suivre (35 %) qui passent dans la barre
 * compacte au défilement ; « Ton bilan » et les 10 dernières parties contre lui. Le menu ⋯ porte Signaler et Bloquer ;
 * un joueur bloqué porte la pastille « Bloqué » et « Débloquer » à la place des actions. Ma propre fiche renvoie au Profil.
 */
export function PlayerPage() {
  const { userId: playerId = '' } = useParams()
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const identity = usePlayerIdentity()
  const screen = usePlayerScreen(playerId)
  const followPlayer = useFollowPlayer()
  const unfollowPlayer = useUnfollowPlayer()
  const challenge = useChallengePlayer()
  const data = screen.data
  const block = useBlockPlayer({ playerId, pseudonym: data?.player.pseudonym ?? '' })
  const confirmBlock = useConfirmBlock()
  const confirmUnfollow = useConfirmUnfollow()
  const src = usePlayerAvatar(data?.player)
  const staff = useSessionScreen().data?.staff ?? false
  const [challengeOpen, setChallengeOpen] = useState(false)
  const [challengeKey, setChallengeKey] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)

  const rating = data?.rating ?? null
  const tier = rating === null ? undefined : tierOf(rating)
  const blocked = data?.blocked ?? false
  const suspended = data?.player.suspended ?? false
  const canAct = Boolean(data && !suspended && !blocked)
  const name = data?.player.pseudonym ?? t('player.title')
  const latest = finishedMatches(data?.recentGames ?? []).slice(0, 10)
  const head = data?.headToHead
  const played = (head?.played ?? 0) > 0

  if (playerId === identity.myId) return <Navigate to={ROUTES.me} replace />

  const openChallenge = () => {
    setChallengeKey((value) => value + 1)
    setChallengeOpen(true)
  }
  const askBlock = () => confirmBlock(name, () => block.block(true))
  const toggleFollow = () => {
    if (!data || followPlayer.isPending || unfollowPlayer.isPending) return
    const send = (next: boolean) =>
      (next ? followPlayer : unfollowPlayer).mutate({ path: { playerId } }, { onError: (error) => toastError(error, t(next ? 'player.followError' : 'player.unfollowError')) })
    if (!data.following) return send(true)
    confirmUnfollow(name, () => send(false))
  }
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.social, { replace: true }))

  return (
    <ParallaxScreen
      heroHeight={HERO_HEIGHT}
      centered
      back={t('topic.back')}
      onBack={back}
      image={data?.bannerUrl ?? undefined}
      title={name}
      premium={data?.player.premium ?? false}
      eyebrow={data ? <Avatar name={name} src={src} tier={tier} size="xxl" /> : undefined}
      actions={
        data ? (
          <>
            {staff && <BarButton icon={ShieldCheckIcon} label={t('moderation.openFile')} onClick={() => void navigate(ROUTES.moderationPlayer(playerId), { state: { from: 'player' } })} />}
            <BarButton icon={DotsThreeIcon} label={t('player.more')} onClick={() => setMenuOpen(true)} />
          </>
        ) : undefined
      }
      intro={
        data ? (
          <div className="grid gap-4">
            {data.bio && !suspended && !blocked && <p className="jo-type-body m-0 text-center text-pretty whitespace-pre-line text-jo-muted">{data.bio}</p>}
            <div className="grid justify-items-center gap-2">
              {data.equippedTitle && (
                <div className="w-full min-w-0 overflow-x-auto overscroll-x-contain">
                  <div className="flex w-max min-w-full justify-center">
                    <TitleRibbon tier={data.equippedTitle.tier} text={titleLabel(data.equippedTitle, language)} width="auto" />
                  </div>
                </div>
              )}
              <div className="flex flex-wrap justify-center gap-2">
                {tier && rating !== null && <Badge variant="tier" tier={tier}>{`${tokens.tier[tier].label} · ${formatNumber(rating, language)}`}</Badge>}
                {data.country && <Pill>{`${countryFlag(data.country)} ${countryName(data.country, language)}`}</Pill>}
                {suspended && <Pill tone="suspended">{t('player.suspended')}</Pill>}
                {blocked && <Pill tone="wrong">{t('player.blockedBadge')}</Pill>}
              </div>
              {!suspended && !blocked && <span className="jo-type-caption text-jo-muted">{presenceLine(data, t)}</span>}
            </div>
            {blocked && (
              <Button full variant="gray" tone="neutral" loading={block.isPending} onClick={() => void block.block(false)}>
                {t('player.unblock')}
              </Button>
            )}
            {canAct && (
              <div className="grid grid-cols-[65fr_35fr] gap-2">
                {/* 65 / 35 : le défi est l'action principale (décision du 2026-11-06). */}
                <Button full icon={LightningIcon} variant="filled" tone="accent" disabled={followPlayer.isPending || unfollowPlayer.isPending} onClick={openChallenge}>
                  {t('player.challenge')}
                </Button>
                <Button
                  full
                  icon={data.following ? CheckIcon : undefined}
                  variant={data.following ? 'gray' : 'tinted'}
                  tone={data.following ? 'neutral' : 'accent'}
                  aria-pressed={data.following}
                  loading={followPlayer.isPending || unfollowPlayer.isPending}
                  onClick={toggleFollow}
                >
                  {t(data.following ? 'player.followed' : 'player.follow')}
                </Button>
              </div>
            )}
          </div>
        ) : undefined
      }
      bottomNav={<TabNav active="social" />}
      overlay={
        data ? (
          <>
            {menuOpen && (
              <div className="absolute inset-0 z-20" onClick={() => setMenuOpen(false)}>
                <Menu
                  className="absolute top-[calc(var(--jo-safe-top,0px)+var(--jo-size-top-bar))] right-3 origin-top-right"
                  items={[
                    {
                      label: t('player.report'),
                      icon: FlagIcon,
                      onClick: () => void navigate(ROUTES.reportPlayer(playerId)),
                    },
                    ...(blocked ? [] : [{ label: t('player.block'), icon: ProhibitIcon, destructive: true, onClick: askBlock }]),
                  ]}
                />
              </div>
            )}
            <TopicPickerSheet
              key={challengeKey}
              title={t('player.challengeTitle', { name })}
              subtitle={t('player.pickTopic')}
              open={challengeOpen}
              busy={challenge.isPending}
              onClose={() => setChallengeOpen(false)}
              onPick={(topic) => challenge.start({ topic, opponent: data.player }, { onSuccess: () => setChallengeOpen(false) })}
            />
          </>
        ) : undefined
      }
    >
      {screen.isPending ? (
        <div className="grid gap-6 px-4 pt-1 pb-6" aria-label={t('home.loading')}>
          <Skeleton shape="row" />
          <Skeleton shape="card" />
        </div>
      ) : screen.isError ? (
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('player.error')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 px-4 pt-4 pb-8">
          <section className="grid gap-3">
            <SectionHeader title={t('player.headToHead', { name })} />
            {played && head ? (
              <>
                <div className="grid grid-cols-3 gap-2">
                  <Stat label={t('profile.wins')} value={formatNumber(head.wins, language)} tone="up" compact />
                  <Stat label={t(head.draws > 1 ? 'profile.draws' : 'profile.draw')} value={formatNumber(head.draws, language)} compact />
                  <Stat label={t('profile.losses')} value={formatNumber(head.losses, language)} tone="down" compact />
                </div>
                <div className="rounded-jo-lg bg-jo-surface p-4">
                  <OutcomeBar wins={head.wins} draws={head.draws} losses={head.losses} />
                </div>
              </>
            ) : (
              <EmptyState icon={SwordIcon} title={t('player.noDuelTitle')} description={t('player.noDuelText', { name })} />
            )}
          </section>
          {played && latest.length > 0 && (
            <section className="grid gap-3">
              <SectionHeader
                title={t('profile.lastGames')}
                action={
                  <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.gamesAgainst(playerId))}>
                    {t('home.seeAll')}
                  </Button>
                }
              />
              <GameGroups games={latest} />
              <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
                <ListRow label={t('home.seeAll')} last onClick={() => void navigate(ROUTES.gamesAgainst(playerId))} />
              </div>
            </section>
          )}
        </div>
      )}
    </ParallaxScreen>
  )
}
