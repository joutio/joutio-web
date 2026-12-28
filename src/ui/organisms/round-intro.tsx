import { LightningIcon } from '@phosphor-icons/react'
import { useState, type CSSProperties } from 'react'
import { cn } from '../lib/cn'
import type { CategoryCode } from '../tokens.generated'
import { RoundDots, type RoundResult } from '../atoms/round-dots'
import { TopicChip } from '../molecules/topic-chip'
import { useT } from '@/lib/i18n'

export type RoundIntroProps = {
  round: number
  total: number
  topic: string
  category: CategoryCode
  results: readonly RoundResult[]
  /** Manche à points doublés. */
  bonus?: boolean
  /** Joue l'ouverture et la fermeture. Sans animation, affiche l'état tenu. */
  animated?: boolean
  /** Durée de la séquence, en ms. */
  duration?: number
  /**
   * Temps déjà écoulé de la fenêtre serveur (`sceneAt`), en ms : la séquence démarre à cet endroit et se termine avec
   * la fenêtre, comme sur le mobile, au lieu de repartir de zéro et d'être coupée avant sa fin.
   */
  elapsedMs?: number
  /** L'écran est couvert : le moment de changer ce qui est dessous. */
  onCovered?: () => void
  /** Fin de la séquence, y compris en mouvement réduit. */
  onComplete?: () => void
  className?: string
}

/** Annonce plein écran d'une manche. */
export function RoundIntro({ round, total, topic, category, results, bonus = false, animated = false, duration = 2400, elapsedMs = 0, onCovered, onComplete, className }: RoundIntroProps) {
  const t = useT()
  // Figé au montage : un nouveau délai relancerait l'animation en cours.
  const [startAt] = useState(() => -Math.min(Math.max(0, elapsedMs), duration))
  return (
    <div
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget) onComplete?.()
      }}
      style={{ '--jo-round-duration': `${duration}ms`, '--jo-round-delay': `${startAt}ms` } as CSSProperties}
      className={cn('relative grid h-full content-center overflow-hidden text-jo-text', animated && 'jo-round-clock', className)}
    >
      {/* Le fond tourne la page avec le bandeau : il le précède à l'entrée et le suit à la sortie. */}
      <div aria-hidden className={cn('absolute inset-0 bg-jo-bg', animated && 'jo-round-veil')} />
      {animated && <span aria-hidden className="jo-round-cover" onAnimationEnd={onCovered} />}
      {/* La boîte s'arrête au bord du bandeau : le sujet en sort par le haut et y rentre. */}
      <div className="relative overflow-hidden pb-6">
        <div className={cn('flex justify-center px-4', animated && 'jo-round-above')}>
          <TopicChip topic={topic} category={category} />
        </div>
      </div>
      <div className={cn('relative grid h-[136px] grid-cols-[auto_auto] items-center justify-center gap-4 bg-jo-accent text-jo-on-accent', animated && 'jo-round-band')}>
        <span className="jo-type-numeric-giant">{round}</span>
        <span className="grid">
          <span className="jo-type-title-2 font-bold">{t('ds.round')}</span>
          <span className="jo-type-callout font-semibold opacity-70">de {total}</span>
        </span>
      </div>
      {/* Même chose sous le bandeau, pour les points et le bonus. */}
      <div className="relative overflow-hidden pt-6">
        <div className={cn('grid justify-items-center gap-3', animated && 'jo-round-below')}>
          <RoundDots results={results} size={12} />
          {/* Place réservée : le bandeau ne bouge pas d'une manche normale à la manche bonus. */}
          <div className="h-8">
            {bonus && (
              <span className="jo-type-callout inline-flex h-8 items-center gap-2 rounded-jo-full bg-jo-warm px-4 font-bold text-jo-accent-ink ring-1 ring-jo-accent">
                <LightningIcon size={16} weight="fill" aria-hidden />
                {t('ds.bonusQuestion')}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}