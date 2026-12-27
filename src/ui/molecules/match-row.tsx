import { RobotIcon } from '@phosphor-icons/react'
import type { ButtonHTMLAttributes } from 'react'
import { cn } from '../lib/cn'
import { TopicVisual } from '../atoms/topic-visual'
import type { CategoryCode } from '../tokens.generated'
import { useT, type MessageKey } from '@/lib/i18n'

export type MatchOutcome = 'win' | 'loss' | 'draw' | 'forfeit'

const OUTCOMES: Record<MatchOutcome, { label: MessageKey; className: string }> = {
  win: { label: 'ds.win', className: 'text-jo-correct' },
  loss: { label: 'ds.loss', className: 'text-jo-wrong' },
  draw: { label: 'ds.draw', className: 'text-jo-muted' },
  forfeit: { label: 'ds.forfeit', className: 'text-jo-muted' },
}

export type MatchRowProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  topic: string
  category: CategoryCode
  /** Pictogramme carré du sujet : premier choix, comme `TopicRow`. */
  pictogram?: string
  /** Vignette : second choix. Absentes ou en échec : pastille et icône de l'univers. */
  image?: string
  sub?: string
  outcome: MatchOutcome
  score: string
  bot?: boolean
  /** Dernière ligne de la liste : sans filet. */
  last?: boolean
}

export function MatchRow({ topic, category, pictogram, image, sub, outcome, score, bot = false, last = false, className, type = 'button', ...props }: MatchRowProps) {
  const t = useT()
  const { label, className: outcomeClass } = OUTCOMES[outcome]
  return (
    <button
      type={type}
      className={cn(
        'jo-transition jo-focus-inset flex min-h-16 w-full cursor-pointer items-center gap-3 px-4 py-2 text-left jo-pressed:bg-jo-hover',
        !last && 'border-b border-jo-border',
        className,
      )}
      {...props}
    >
      <TopicVisual category={category} pictogram={pictogram} image={image}>
        {bot && (
          <span className="absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-jo-full bg-jo-raised text-jo-muted ring-2 ring-jo-surface">
            <RobotIcon size={12} aria-hidden />
            <span className="sr-only">{`, ${t('ds.againstBot')}`}</span>
          </span>
        )}
      </TopicVisual>
      <span className="grid min-w-0 flex-1">
        <strong className="jo-type-headline truncate">{topic}</strong>
        {sub && <span className="jo-type-caption truncate text-jo-muted">{sub}</span>}
      </span>
      <span className="grid flex-none justify-items-end gap-0.5">
        <span className={cn('jo-type-caption font-semibold', outcomeClass)}>{t(label)}</span>
        <span className="jo-type-callout font-mono font-semibold">{score}</span>
      </span>
    </button>
  )
}
