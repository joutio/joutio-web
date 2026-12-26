import { ArrowDownIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { cn } from '../lib/cn'

export type EloSummaryProps = {
  elo: number
  /** Variation de la partie. */
  delta: number
  /** Rang atteint, par exemple `Or`. */
  rank: string
  /** Seuil du rang atteint. */
  floor: number
  /** Rang suivant et son seuil ; absent au rang maximal (ni jauge ni reste à gagner). */
  next?: { rank: string; at: number }
  /** Écran court : Elo en `numeric-large`. */
  compact?: boolean
  className?: string
}

const percent = (value: number) => `${Math.min(100, Math.max(0, value))}%`

/** Le rang : Elo, variation de la partie, et jauge jusqu'au rang suivant, où la part de la partie est en couleur. */
export function EloSummary({ elo, delta, rank, floor, next, compact = false, className }: EloSummaryProps) {
  const t = useT()
  const sign = delta > 0 ? '+' : ''
  const tone = delta > 0 ? 'text-jo-correct' : delta < 0 ? 'text-jo-wrong' : 'text-jo-muted'
  // La partie a fait repasser sous le seuil du rang suivant : on le dit, la couleur ne suffit pas.
  const demoted = next !== undefined && elo - delta >= next.at
  const share = (value: number) => (next ? ((value - floor) / (next.at - floor)) * 100 : 0)
  // Acquis avant la partie, puis ce qu'elle a ajouté (vert) ou retiré (rouge).
  const kept = share(Math.min(elo, elo - delta))
  const moved = share(Math.max(elo, elo - delta)) - Math.max(0, kept)
  return (
    <div className={cn('grid w-full justify-items-center text-center', compact ? 'gap-1' : 'gap-4', className)}>
      <span className="jo-type-callout flex items-center gap-1 font-semibold text-jo-muted">
        {t('ds.rankTitle', { rank })}
        {demoted && <ArrowDownIcon size={14} weight="bold" aria-hidden />}
      </span>
      <div className="flex items-baseline gap-2">
        <strong className={compact ? 'jo-type-numeric-large' : 'jo-type-numeric-hero'}>{elo}</strong>
        <strong className={cn('jo-type-numeric-medium', tone)}>{`${sign}${delta}`}</strong>
      </div>
      {next && (
        <>
          <div className="flex w-full max-w-72 items-center gap-2">
            <span className="jo-type-caption flex-none text-jo-muted">{rank}</span>
            <span aria-hidden className="relative h-3.5 flex-1 overflow-hidden rounded-jo-full bg-jo-raised">
              <span className="absolute inset-y-0 left-0 bg-jo-text" style={{ width: percent(kept) }} />
              <span className={cn('absolute inset-y-0', delta < 0 ? 'bg-jo-wrong' : 'bg-jo-correct')} style={{ left: percent(kept), width: percent(moved) }} />
            </span>
            <span className="jo-type-caption flex-none text-jo-muted">{next.rank}</span>
          </div>
          <span className="jo-type-callout text-jo-muted">
            {demoted ? (
              <>
                <strong className="block text-jo-text">{t('ds.rankDemoted', { rank })}</strong>
                {t('ds.rankRecover', { left: next.at - elo, next: next.rank })}
              </>
            ) : (
              t('ds.rankRemaining', { left: Math.max(0, next.at - elo), next: next.rank })
            )}
          </span>
        </>
      )}
    </div>
  )
}
