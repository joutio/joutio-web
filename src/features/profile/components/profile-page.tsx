import { useSessionScreen } from '@joutio/client/account'
import { countryFlag, countryName } from '@joutio/client/core/geo'
import { moderationWaiting, useModerationHomeScreen } from '@joutio/client/moderation'
import { useProfileScreen } from '@joutio/client/player'
import { GavelIcon, GearSixIcon, PencilSimpleIcon, ShareNetworkIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGuest } from '@/features/me'
import { NotificationBell } from '@/features/notifications'
import { useShare } from '@/features/share'
import { GuestTab, TabNav } from '@/features/shell'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT, type MessageKey } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { useTabParam } from '@/shared/use-tab-param'
import { tierOf } from '@/shared/tier'
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  BarButton,
  Segmented,
  MobileSheet,
  ParallaxScreen,
  Pill,
  RankLadder,
  Skeleton,
  Stat,
  TabPanel,
  TitleRibbon,
  tokens,
  useRegular,
  type TierCode,
} from '@/ui'
import { useCollection } from '../hooks/use-collection'
import { badgesSummary, familiesOf, type BadgeFamilySummary } from '../lib/badges'
import { RANKS, rankRule, titleLabel } from '../lib/ranks'
import { ArticleSheet } from './article-sheet'
import { CollectionTab } from './collection-tab'
import { BadgesTab, GamesTab, StatsTab, TitlesTab } from './profile-tabs'
import { StreakTab } from './streak-tab'
import { errorText } from '@/shared/error'

type Tab = 'games' | 'stats' | 'streak' | 'badges' | 'titles' | 'collection'

const TABS: readonly { value: Tab; label: MessageKey }[] = [
  { value: 'games', label: 'profile.tabGames' },
  { value: 'stats', label: 'profile.tabStats' },
  { value: 'streak', label: 'profile.streak' },
  { value: 'badges', label: 'profile.tabBadges' },
  { value: 'titles', label: 'profile.tabTitles' },
  { value: 'collection', label: 'collection.tab' },
]

/** Bannière de 336 px : avatar de 88 px, même distance sous la barre que la Fiche sujet (`profil.md` § 7). */
const HERO_HEIGHT = 336

/** Les sept rangs, le mien agrandi, les suivants verrouillés (feuille Rangs). */
function Ranks({ name, src, tier }: { name: string; src?: string; tier?: TierCode }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const current = tier ? RANKS.indexOf(tier) : -1
  return (
    <ul className="m-0 list-none overflow-hidden rounded-jo-md p-0">
      {RANKS.map((rank, index) => {
        const mine = index === current
        return (
          <li key={rank} className={`flex items-center gap-3 px-4 py-2 ${mine ? 'bg-jo-raised' : ''}`}>
            <Avatar name={name} src={src} tier={rank} size={mine ? 'lg' : 'list'} locked={index > current} />
            <span className="grid min-w-0 flex-1">
              <strong className="jo-type-headline truncate">{tokens.tier[rank].label}</strong>
              <span className="jo-type-caption truncate text-jo-muted">{rankRule(rank, t, language)}</span>
            </span>
            {mine && <Pill>{t('profile.yourRank')}</Pill>}
          </li>
        )
      })}
    </ul>
  )
}

/** Pour le staff : Modération, et tout ce qui y attend. */
function ModerationButton() {
  const t = useT()
  const navigate = useNavigate()
  const waiting = useModerationHomeScreen().data
  return <BarButton icon={GavelIcon} label={t('moderation.title')} reports={waiting && moderationWaiting(waiting)} onClick={() => void navigate(ROUTES.moderation)} />
}

/** Profil ; un invité n'en a pas : l'onglet dit ce qu'un compte lui apporterait, sans rien lire. */
export function ProfilePage() {
  const askAccount = useGuest()
  return askAccount ? <GuestTab tab="profile" onAsk={askAccount} /> : <MemberProfile />
}

/**
 * Profil (`design/specs/screens/profil.md`, lab `/screens/profil?view=compact`) : bannière en parallaxe, avatar et
 * pseudonyme centrés, titre porté, rang, pays et compteurs, puis onglets Parties, Statistiques, Série, Badges, Titres et Coffre.
 * Éditer le profil et Partager (lien universel, `partage.md`) avant les compteurs. Tout se lit sur `ProfileScreen`, sauf
 * les onglets Série et Coffre, qui ont leur écran.
 */
function MemberProfile() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const regular = useRegular()
  const staff = useSessionScreen().data?.staff ?? false
  const screen = useProfileScreen()
  const data = screen.data
  const player = data?.player ?? null
  const src = usePlayerAvatar(player)
  const [tab, setTab] = useTabParam<Tab>(['games', 'stats', 'streak', 'badges', 'titles', 'collection'], 'games')
  const collection = useCollection()
  const [ranksOpen, setRanksOpen] = useState(false)
  const [family, setFamily] = useState<BadgeFamilySummary>()
  const [familyOpen, setFamilyOpen] = useState(false)

  // Elo `null` avant le premier duel classé : ni rang ni badge.
  const rating = data?.rating ?? null
  const tier = rating === null ? undefined : tierOf(rating)
  const worn = data?.equippedTitle ?? null
  const name = player?.pseudonym ?? t('nav.profile')
  const badges = data?.badges
  const families = useMemo(() => (badges ? familiesOf(badges, t, language) : []), [badges, t, language])

  const share = useShare()
  const shareProfile = () => {
    if (!player) return
    share({ kind: 'profile', id: player.playerId, title: t('share.profileTitle'), text: t('share.profileText') })
  }

  if (screen.isError) {
    return (
      <ParallaxScreen title={t('nav.profile')} bottomNav={<TabNav active="profile" />}>
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('profile.error')}
          description={errorText(screen.error)}
          action={
            <Button loading={screen.isRefetching} onClick={() => void screen.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      </ParallaxScreen>
    )
  }

  const counters = [
    { label: t('profile.games'), value: data ? formatNumber(data.games, language) : '—' },
    { label: t('profile.followers'), value: data ? formatNumber(data.followers, language) : '—' },
    { label: t('profile.following'), value: data ? formatNumber(data.following, language) : '—' },
  ]

  return (
    <ParallaxScreen
      heroHeight={HERO_HEIGHT}
      centered
      image={data?.bannerUrl ?? undefined}
      title={name}
      premium={player?.premium === true}
      eyebrow={data ? <Avatar name={name} src={src} tier={tier} size="xxl" /> : undefined}
      actions={
        <>
          <NotificationBell />
          {/* En largeur « regular », ces deux entrées sont en bas du rail. */}
          {!regular && staff && <ModerationButton />}
          {!regular && <BarButton icon={GearSixIcon} label={t('profile.settings')} onClick={() => void navigate(ROUTES.settings)} />}
        </>
      }
      intro={
        <div className="grid gap-4">
          {data?.bio && <p className="jo-type-body m-0 text-center text-pretty whitespace-pre-line text-jo-muted">{data.bio}</p>}
          <div className="grid justify-items-center gap-2">
            {worn && (
              <div className="w-full min-w-0 overflow-x-auto overscroll-x-contain">
                <div className="flex w-max min-w-full justify-center">
                  <TitleRibbon tier={worn.tier} text={titleLabel(worn, language)} width="auto" />
                </div>
              </div>
            )}
            <div className="flex flex-wrap justify-center gap-2">
              {!data ? (
                <Skeleton className="h-7 w-40" />
              ) : tier && rating !== null ? (
                <Badge variant="tier" tier={tier}>{`${tokens.tier[tier].label} · ${formatNumber(rating, language)}`}</Badge>
              ) : null}
              {data?.country && <Pill>{`${countryFlag(data.country)} ${countryName(data.country, language)}`}</Pill>}
            </div>
          </div>
          {/* Même gabarit que Défier / Suivre de la Fiche joueur : taille M, 65 / 35, avant les compteurs (`profil.md` § 1). */}
          <div className="grid grid-cols-[65fr_35fr] gap-2">
            <Button full variant="tinted" icon={PencilSimpleIcon} disabled={!data} onClick={() => void navigate(ROUTES.editProfile)}>
              {t('profile.edit')}
            </Button>
            <Button full variant="gray" icon={ShareNetworkIcon} disabled={!data} onClick={shareProfile}>
              {t('profile.share')}
            </Button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {counters.map((counter) => (
              <Stat key={counter.label} {...counter} compact />
            ))}
          </div>
        </div>
      }
      sticky={
        <div className="px-4 py-2">
          <Segmented tabs label={t('profile.tabs')} options={TABS.map((item) => ({ value: item.value, label: t(item.label) }))} value={tab} onChange={setTab} scrollable />
        </div>
      }
      bottomNav={<TabNav active="profile" />}
      overlay={
        <>
          <MobileSheet open={ranksOpen} onClose={() => setRanksOpen(false)} title={t('profile.ranks')}>
            <Ranks name={name} src={src} tier={tier} />
          </MobileSheet>
          <ArticleSheet {...collection.sheet} />
          {family && (
            <MobileSheet open={familyOpen} onClose={() => setFamilyOpen(false)} title={family.name}>
              <div className="grid gap-3">
                <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{family.description}</p>
                <RankLadder rungs={family.rungs} icon={family.icon} />
              </div>
            </MobileSheet>
          )}
        </>
      }
    >
      {!data ? (
        <div className="grid gap-6 px-4 pt-1 pb-6" aria-label={t('home.loading')}>
          <Skeleton shape="card" />
          <Skeleton shape="card" />
        </div>
      ) : (
        <TabPanel
          value={tab}
          pages={[
            { value: 'games', content: <GamesTab games={data.recentGames} total={data.totalGames} /> },
            {
              value: 'stats',
              content: (
                <StatsTab
                  tier={tier}
                  rating={rating ?? 0}
                  statistics={data.statistics}
                  onRanks={() => setRanksOpen(true)}
                />
              ),
            },
            { value: 'streak', content: <StreakTab /> },
            {
              value: 'badges',
              content: (
                <BadgesTab
                  families={families}
                  summary={badgesSummary(data.badges, t)}
                  onOpen={(next) => {
                    setFamily(next)
                    setFamilyOpen(true)
                  }}
                />
              ),
            },
            { value: 'titles', content: <TitlesTab titles={data.recentTitles} total={data.totalTitles} equipped={worn} /> },
            { value: 'collection', content: <CollectionTab collection={collection} /> },
          ]}
        />
      )}
    </ParallaxScreen>
  )
}
