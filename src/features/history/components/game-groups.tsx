import type { MatchItem } from '@joutio/client/game'
import { dayLabel } from '@joutio/client/core/i18n'
import { playerName } from '@joutio/client/player'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { finishedMatches, groupByDay, matchOutcome, matchScore } from '@/shared/match'
import { ROUTES } from '@/shared/routes'
import { MatchRow } from '@/ui'

/**
 * Parties groupées par jour, une carte de `MatchRow` par jour (`historique.md`) : le sujet en titre, l'adversaire ou
 * « Entraînement » dessous, l'issue et le score. Une ligne ouvre le Résultat de la partie.
 */
export function GameGroups({ games }: { games: readonly MatchItem[] }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const groups = groupByDay(finishedMatches(games), (game) => game.playedAt, (date) => dayLabel(date, language, { today: t('topic.today'), yesterday: t('topic.yesterday') }))
  return (
    <>
      {groups.map((group) => (
        <section key={group.day} className="grid gap-2">
          <span className="jo-type-caption font-semibold text-jo-muted">{group.day}</span>
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            {group.items.map((game, index) => (
              <MatchRow
                key={game.gameId}
                topic={game.topic?.name ?? ''}
                category={game.topic?.category ?? 'GENERAL'}
                pictogram={game.topic?.pictogramUrl ?? undefined}
                image={game.topic?.bannerUrl ?? undefined}
                sub={game.opponentType === 'BOT' ? t('history.training') : (game.opponent ? playerName(game.opponent, t) : t('topic.opponent'))}
                outcome={matchOutcome(game) ?? 'draw'}
                score={matchScore(game)}
                bot={game.opponentType === 'BOT'}
                last={index === group.items.length - 1}
                onClick={() => void navigate(ROUTES.result(game.gameId))}
              />
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
