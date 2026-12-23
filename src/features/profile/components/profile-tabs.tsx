import type { MatchItem } from '@joutio/client/game'
import type { EquippedTitleItem, ProfileScreen, TitleItem } from '@joutio/client/player'
import { ChartLineUpIcon, ClockCounterClockwiseIcon, CrownSimpleIcon, MedalIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { GameGroups } from '@/features/history'
import { dayLabel, formatNumber, useWearTitle } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { BadgeFamilyRow, Button, EmptyState, OutcomeBar, ProgressBar, SectionHeader, Skeleton, Stat, Streak, TitleRow, TopicsDonut, categoryColor, type TierCode } from '@/ui'
import type { BadgeFamilySummary } from '../lib/badges'
import { rankProgress, titleLabel } from '../lib/ranks'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

export type StatsTabProps = {
  /** Série et semaine, lues sur l'écran Série (partagé avec le calendrier) ; absentes pendant la lecture. */
  streak?: { count: number; hint: string; week: Parameters<typeof Streak>[0]['week'] }
  tier: TierCode | undefined
  rating: number
  statistics: ProfileScreen['statistics']
  onRanks: () => void
}

/** Onglet Statistiques : série, rang, bilan et sujets joués (`profil.md` § 2). */
export function StatsTab({ streak, tier, rating, statistics, onRanks }: StatsTabProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const { wins, draws, losses, topics } = statistics
  const rank = tier ? rankProgress(tier, rating, t, language) : undefined
  // Un sujet disparu rejoint « Autres », avec les sujets au-delà des plus joués réunis par le serveur.
  const donut = useMemo(
    () =>
      topics.segments.flatMap(({ topic, topicId, games }) =>
        topic && games > 0 ? [{ key: topicId, label: topic.name, value: games, color: categoryColor(topic.category) }] : [],
      ),
    [topics],
  )
  const otherGames = topics.otherGames + topics.segments.reduce((sum, segment) => sum + (segment.topic ? 0 : segment.games), 0)
  const played = wins + draws + losses > 0

  return (
    <div className="grid gap-6 px-4 pt-1 pb-8">
      <section className="grid gap-3">
        <SectionHeader
          title={t('profile.streak')}
          action={
            <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.myStreak)}>
              {t('profile.calendar')}
            </Button>
          }
        />
        <div className="rounded-jo-lg bg-jo-surface p-4">{streak ? <Streak count={streak.count} hint={streak.hint} week={streak.week} /> : <Skeleton shape="card" />}</div>
      </section>
      {!played ? (
        <EmptyState icon={ChartLineUpIcon} title={t('profile.noStatsTitle')} description={t('profile.noStatsText')} />
      ) : (
        <>
          <section className="grid gap-3">
            <SectionHeader
              title={t('profile.rank')}
              action={
                <Button variant="plain" size="S" onClick={onRanks}>
                  {t('profile.allRanks')}
                </Button>
              }
            />
            <div className="grid gap-2 rounded-jo-lg bg-jo-surface p-4">
              {rank && tier && (
                <>
                  <ProgressBar value={rank.progress} label={rank.label} tone={tier} />
                  <span className="jo-type-caption text-jo-muted">{rank.next}</span>
                </>
              )}
            </div>
          </section>
          <section className="grid gap-3">
            <SectionHeader title={t('profile.outcomes')} />
            <div className="grid grid-cols-3 gap-2">
              <Stat label={t('profile.wins')} value={formatNumber(wins, language)} tone="up" compact />
              <Stat label={t(draws > 1 ? 'profile.draws' : 'profile.draw')} value={formatNumber(draws, language)} compact />
              <Stat label={t('profile.losses')} value={formatNumber(losses, language)} tone="down" compact />
            </div>
            <div className="rounded-jo-lg bg-jo-surface p-4">
              <OutcomeBar wins={wins} draws={draws} losses={losses} />
            </div>
          </section>
          <section className="grid gap-3">
            <SectionHeader
              title={t('profile.playedTopics')}
              action={
                <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.myPlayedTopics)}>
                  {t('home.seeAll')}
                </Button>
              }
            />
            <div className="rounded-jo-lg bg-jo-surface p-2">
              <TopicsDonut label={t('profile.playedTopics')} data={donut} otherValue={otherGames} otherLabel={t('profile.others')} />
            </div>
          </section>
        </>
      )}
    </div>
  )
}

/** Onglet Badges : résumé, puis une ligne par famille ; toucher une ligne ouvre son échelle. */
export function BadgesTab({ families, summary, onOpen }: { families: BadgeFamilySummary[]; summary: string; onOpen: (family: BadgeFamilySummary) => void }) {
  const t = useT()
  if (families.every((family) => family.progress === 0 && family.earned === 0))
    return <EmptyState icon={MedalIcon} title={t('profile.noBadgesTitle')} description={t('profile.noBadgesText')} />
  return (
    <div className="grid gap-3 px-4 pt-1 pb-8">
      <span className="jo-type-caption text-jo-muted">{summary}</span>
      {families.map((family) => (
        <BadgeFamilyRow key={family.family} name={family.name} icon={family.icon} remaining={family.remaining} feats={family.feats} earned={family.earned} progress={family.progress} onClick={() => onOpen(family)} />
      ))}
    </div>
  )
}

const sameTitle = (a: { topicId: string; tier: string }, b: { topicId: string; tier: string } | null) => b !== null && a.topicId === b.topicId && a.tier === b.tier

/** Onglet Titres : les 5 derniers titres débloqués (`ProfileScreen.recentTitles`), groupés par jour (`profil.md` § 2). */
export function TitlesTab({ titles, equipped }: { titles: readonly TitleItem[]; equipped: EquippedTitleItem | null }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const wear = useWearTitle()
  if (titles.length === 0) return <EmptyState icon={CrownSimpleIcon} title={t('profile.noTitlesTitle')} description={t('profile.noTitlesText')} />
  const groups: { day: string; titles: TitleItem[] }[] = []
  for (const title of titles) {
    const day = dayLabel(new Date(title.unlockedAt), language, { today: t('topic.today'), yesterday: t('topic.yesterday') })
    const last = groups[groups.length - 1]
    if (last?.day === day) last.titles.push(title)
    else groups.push({ day, titles: [title] })
  }
  return (
    <div className="grid gap-4 px-4 pt-1 pb-8">
      <SectionHeader
        title={t('profile.lastTitles')}
        action={
          <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.myTitles)}>
            {t('home.seeAll')}
          </Button>
        }
      />
      {groups.map((group) => (
        <section key={group.day} className="grid gap-2">
          <span className="jo-type-caption font-semibold text-jo-muted">{group.day}</span>
          <div className={CARD}>
            {group.titles.map((title, index) => {
              const worn = sameTitle(title, equipped)
              return (
                <TitleRow
                  key={`${title.topicId}:${title.tier}`}
                  tier={title.tier}
                  title={titleLabel(title, language)}
                  topic={title.topic?.name}
                  worn={worn}
                  onWear={() => {
                    if (!wear.isPending) wear.mutate(worn ? null : { topicId: title.topicId, tier: title.tier })
                  }}
                  last={index === group.titles.length - 1}
                />
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}

/** Onglet Historique : les dernières parties, groupées par jour. */
export function HistoryTab({ games }: { games: readonly MatchItem[] }) {
  const t = useT()
  const navigate = useNavigate()
  return (
    <div className="grid gap-4 px-4 pt-1 pb-8">
      <SectionHeader
        title={t('profile.lastGames')}
        action={
          <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.myGames())}>
            {t('home.seeAll')}
          </Button>
        }
      />
      {games.length === 0 ? <EmptyState icon={ClockCounterClockwiseIcon} title={t('history.empty')} description={t('history.emptyText')} /> : <GameGroups games={games} />}
    </div>
  )
}
