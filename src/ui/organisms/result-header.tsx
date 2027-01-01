import { ClockIcon, LightningIcon } from '@phosphor-icons/react'
import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { Avatar, type AvatarProps } from '../atoms/avatar'
import { PlayerLink, PlayerName } from '../molecules/player-name'
import type { MatchOutcome } from '../molecules/match-row'
import { RoundDots, type RoundResult } from '../atoms/round-dots'
import { TopicChip } from '../molecules/topic-chip'
import type { CategoryCode } from '../tokens.generated'
import { useT, type MessageKey } from '@/lib/i18n'

const OUTCOMES: Record<MatchOutcome, { label: MessageKey; className: string; me: string; opponent: string }> = {
  win: { label: 'ds.win', className: 'text-jo-accent-ink', me: 'text-jo-correct', opponent: 'text-jo-wrong' },
  loss: { label: 'ds.loss', className: 'text-jo-text', me: 'text-jo-wrong', opponent: 'text-jo-correct' },
  draw: { label: 'ds.draw', className: 'text-jo-text', me: 'text-jo-text', opponent: 'text-jo-text' },
  forfeit: { label: 'ds.forfeit', className: 'text-jo-muted', me: 'text-jo-muted', opponent: 'text-jo-muted' },
}

export type ResultPlayer = Pick<AvatarProps, 'src' | 'tier'> & {
  name: string
  score: number
  /** Résultat de chaque manche, une pastille par entrée. */
  streak: readonly RoundResult[]
  /** `PremiumBadge` après le pseudonyme. */
  premium?: boolean
  /** Encore sur le résultat, ou parti. Absent : présence non suivie (robot). */
  here?: boolean
  /** `SpeechBubble` posée au-dessus de l'avatar, sans rien décaler. */
  bubble?: ReactNode
  /** Avatar et pseudonyme ouvrent la fiche du joueur. */
  onOpen?: () => void
}

function PlayerLabel({ player }: { player: ResultPlayer }) {
  return (
    <div className="grid min-w-0 justify-items-center gap-1 text-center">
      <PlayerLink onOpen={player.onOpen} name={player.name} className="flex justify-center">
        <PlayerName name={player.name} premium={player.premium} className="jo-type-headline justify-center" />
      </PlayerLink>
      <RoundDots results={player.streak} size={10} className="mt-1" />
    </div>
  )
}

/** Avatar, présence du salon en plus petit, et bulle. */
function PlayerAvatar({ player, side }: { player: ResultPlayer; side: 'me' | 'opponent' }) {
  const t = useT()
  return (
    <div className="relative">
      <PlayerLink onOpen={player.onOpen} name={player.name} className="rounded-jo-full">
        <Avatar name={player.name} src={player.src} tier={player.tier} size="xl" />
      </PlayerLink>
      {player.here !== undefined && (
        <span
          role="img"
          aria-label={t(player.here ? 'result.opponentHere' : 'result.opponentGone', { name: player.name })}
          className={cn('absolute right-0 bottom-0 grid size-6 place-items-center rounded-jo-full border-2 border-jo-bg', player.here ? 'bg-jo-correct text-jo-bg' : 'bg-jo-raised text-jo-muted')}
        >
          {player.here ? <LightningIcon size={12} weight="fill" aria-hidden /> : <ClockIcon size={12} weight="bold" aria-hidden />}
        </span>
      )}
      {player.bubble && <div className={cn('absolute bottom-[calc(100%+6px)] z-10', side === 'me' ? 'left-0' : 'right-0')}>{player.bubble}</div>}
    </div>
  )
}

export type ResultHeaderProps = {
  outcome: MatchOutcome
  /** Sujet et univers sous l'issue. Absents sur un écran court ; très court, la barre du haut les porte. */
  topic?: string
  category?: CategoryCode
  /** Sujet de l'équipe : badge officiel après son nom. */
  official?: boolean
  me: ResultPlayer
  opponent: ResultPlayer
  /** `contents` : l'écran espace lui-même l'issue et le face-à-face. */
  className?: string
}

export function ResultHeader({ outcome, topic, category, official, me, opponent, className }: ResultHeaderProps) {
  const t = useT()
  const { label, className: outcomeClass, me: myScore, opponent: opponentScore } = OUTCOMES[outcome]
  return (
    <div className={cn('grid w-full gap-4', className)}>
      <div className="grid grid-cols-1 justify-items-center gap-3 text-center">
        <h1 className={cn('jo-type-hero', outcomeClass)}>{t(label)}</h1>
        {/* Largeur bornée : une bulle peut s'ouvrir de chaque côté. */}
        {topic && category && <TopicChip topic={topic} category={category} official={official} className="max-w-[calc(100%-9.5rem)]" />}
      </div>
      <div className="grid gap-4">
      <div className="grid grid-cols-[72px_minmax(0,1fr)_72px] items-center gap-3">
        <PlayerAvatar player={me} side="me" />
        <div role="img" className="@container min-w-0" aria-label={t('ds.scoreA11y', { mine: me.score, theirs: opponent.score })}>
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
            <strong className={cn('jo-type-numeric-large jo-result-score justify-self-start', myScore)}>{me.score}</strong>
            <LightningIcon size={24} weight="fill" className="text-jo-accent-ink" aria-hidden />
            <strong className={cn('jo-type-numeric-large jo-result-score justify-self-end', opponentScore)}>{opponent.score}</strong>
          </div>
        </div>
        <PlayerAvatar player={opponent} side="opponent" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start gap-2">
        <PlayerLabel player={me} />
        <span className="jo-type-caption pt-1 font-semibold text-jo-muted">vs</span>
        <PlayerLabel player={opponent} />
      </div>
      </div>
    </div>
  )
}
