import type { MatchItem } from '@joutio/client/game'
import { rankBeyond, titleLabel, type LeaderboardRowItem, type MasteryItem, type TopicTitleItem } from '@joutio/client/topics'
import { playerName } from '@joutio/client/player'
import { SwordIcon, TrophyIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { finishedMatches, groupByDay, matchOutcome, matchScore } from '@/shared/match'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, MatchRow, PlayerRow, Podium, RankingGap, SectionHeader, SeeAllRow, TitleRow } from '@/ui'
import { useWearTitle } from '../hooks/use-topic'
import { dayLabel, formatNumber } from '../lib/format'

/** Onglet Parties : mes 10 dernières parties du sujet (`TopicScreen.recentGames`), groupées par jour. */
export function GamesTab({ topicId, games, total }: { topicId: string; games: readonly MatchItem[]; total: number }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  // Parties terminées seulement : une partie en cours ou annulée n'a pas d'issue à montrer.
  const finished = finishedMatches(games)
  const groups = groupByDay(finished, (game) => game.playedAt, (date) => dayLabel(date, language, { today: t('topic.today'), yesterday: t('topic.yesterday') }))
  const sub = (game: MatchItem) =>
    game.opponentType === 'BOT' ? t('topic.training') : game.xp === null ? undefined : t('common.xpSigned', { sign: game.xp >= 0 ? '+' : '−', xp: formatNumber(Math.abs(game.xp), language) })

  return (
    <div className="grid gap-4 px-4">
      <SectionHeader
        title={t('topic.lastGames')}
        action={
          <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.myGames(topicId))}>
            {t('home.seeAll')}
          </Button>
        }
      />
      {groups.length === 0 ? (
        <EmptyState icon={SwordIcon} title={t('topic.noGamesTitle')} description={t('topic.noGamesText')} />
      ) : (
        groups.map((group) => (
          <section key={group.day} className="grid gap-2">
            <span className="jo-type-caption font-semibold text-jo-muted">{group.day}</span>
            <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
              {group.items.map((game, index) => (
                <MatchRow
                  key={game.gameId}
                  topic={game.opponent ? playerName(game.opponent, t) : t(game.opponentType === 'BOT' ? 'topic.bot' : 'topic.opponent')}
                  category={game.topic?.category ?? 'GENERAL'}
                  pictogram={game.topic?.pictogramUrl ?? undefined}
                  image={game.topic?.bannerUrl ?? undefined}
                  sub={sub(game)}
                  outcome={matchOutcome(game) ?? 'draw'}
                  score={matchScore(game)}
                  bot={game.opponentType === 'BOT'}
                  last={index === group.items.length - 1}
                  onClick={() => void navigate(ROUTES.result(game.gameId))}
                />
              ))}
            </div>
          </section>
        ))
      )}
      <SeeAllRow total={total} shown={finished.length} noun="games" onClick={() => void navigate(ROUTES.myGames(topicId))} />
    </div>
  )
}

/** Une ligne de classement : ouvre la fiche du joueur (la mienne : le Profil). */
function BoardRow({ entry, highlight, last }: { entry: LeaderboardRowItem; highlight: boolean; last: boolean }) {
  const language = useLanguageStore((state) => state.language)
  const src = usePlayerAvatar(entry.player)
  const identity = usePlayerIdentity()
  return (
    <PlayerRow
      rank={entry.rank}
      name={entry.player.pseudonym}
      premium={entry.player.premium}
      src={src}
      trail={formatNumber(entry.xp, language)}
      highlight={highlight}
      last={last}
      onClick={identity.open(entry.player.playerId)}
    />
  )
}

/**
 * Un classement : podium, rangs suivants, et le joueur connecté, à sa place ou, classé plus loin, en dernière ligne après « … »
 * (`RankingList` du lab). Sur le podium, il n'est pas répété.
 */
export function Board({ rows, me }: { rows: readonly LeaderboardRowItem[]; me: LeaderboardRowItem | null }) {
  const rest = rows.slice(3)
  const beyond = rankBeyond(rows, me)
  return (
    <>
      <BoardPodium entries={rows} />
      {rest.length > 0 && (
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          {rest.map((entry, index) => (
            <BoardRow key={entry.player.playerId} entry={entry} highlight={entry.player.playerId === me?.player.playerId} last={index === rest.length - 1 && !beyond} />
          ))}
          {beyond?.skipped && <RankingGap {...beyond.skipped} />}
          {beyond && <BoardRow entry={beyond.me} highlight last />}
        </div>
      )}
    </>
  )
}

/** Podium des trois premiers d'un classement, chacun avec son avatar. */
function BoardPodium({ entries }: { entries: readonly LeaderboardRowItem[] }) {
  const language = useLanguageStore((state) => state.language)
  const identity = usePlayerIdentity()
  const [first, second, third] = entries
  const avatars = [usePlayerAvatar(first?.player), usePlayerAvatar(second?.player), usePlayerAvatar(third?.player)]
  return (
    <Podium
      players={entries.slice(0, 3).map((entry, index) => ({
        name: entry.player.pseudonym,
        src: avatars[index],
        value: formatNumber(entry.xp, language),
        premium: entry.player.premium,
        onOpen: identity.open(entry.player.playerId),
      }))}
    />
  )
}

/** Onglet Classement : Top 10 depuis toujours (`TopicScreen.leaderboard`), podium, rangs 4 à 10, puis le joueur s'il est plus loin. */
export function BoardTab({ topicId, rows, me }: { topicId: string; rows: readonly LeaderboardRowItem[]; me: LeaderboardRowItem | null }) {
  const t = useT()
  const navigate = useNavigate()
  return (
    <div className="grid gap-3 px-4">
      <SectionHeader
        title={t('topic.top10')}
        action={
          <Button variant="plain" size="S" onClick={() => void navigate(ROUTES.topicLeaderboard(topicId))}>
            {t('topic.allRankings')}
          </Button>
        }
      />
      <span className="jo-type-caption text-pretty text-jo-muted">{t('topic.boardLegend')}</span>
      {rows.length === 0 ? (
        <EmptyState icon={TrophyIcon} title={t('topic.boardEmptyTitle')} description={t('topic.boardEmptyText')} />
      ) : (
        <Board rows={rows} me={me} />
      )}
    </div>
  )
}

/** Onglet Progression : les sept titres du sujet (`TopicScreen.titles`) et leurs conditions. Un seul porté. */
export function ProgressTab({ topicId, topicName, mastery, titles }: { topicId: string; topicName: string; mastery: MasteryItem; titles: readonly TopicTitleItem[] }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const wear = useWearTitle()

  // Un titre verrouillé dit ce qui manque : le premier une partie humaine terminée, les suivants l'XP de leur seuil.
  const progressOf = (title: TopicTitleItem, index: number) => {
    if (title.unlockedAt !== null) return undefined
    if (index === 0) return { value: 0, label: t('topic.oneGameLeft') }
    return {
      value: Math.min(100, (mastery.xp / title.xpThreshold) * 100),
      label: t('topic.xpLeft', { xp: formatNumber(Math.max(0, title.xpThreshold - mastery.xp), language) }),
    }
  }

  return (
    <div className="grid gap-4 px-4">
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {titles.map((title, index) => (
          <TitleRow
            key={title.tier}
            tier={title.tier}
            title={titleLabel({ tier: title.tier, topicName, custom: title.title }, language)}
            progress={progressOf(title, index)}
            locked={title.unlockedAt === null}
            worn={title.worn}
            wearing={(title.worn && wear.takingOff) || (wear.wearing?.topicId === topicId && wear.wearing.tier === title.tier)}
            disabled={wear.isPending}
            onWear={() => {
              if (!wear.isPending) wear.mutate(title.worn ? null : { topicId, tier: title.tier })
            }}
            last={index === titles.length - 1}
          />
        ))}
      </div>
    </div>
  )
}
