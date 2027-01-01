import { LightningIcon } from '@phosphor-icons/react'
import { useState, type CSSProperties, type ReactNode } from 'react'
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
  /** Sujet de l'équipe : badge officiel après son nom. */
  official?: boolean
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
  /** Déjà en place, sans entrée : ce sont les volets de `VersusIntro` qui la découvrent. */
  opened?: boolean
  /** L'écran placé sous le volet : recouvert à l'entrée, découvert à la sortie. */
  background?: ReactNode
  /** L'écran est couvert : le moment de changer ce qui est dessous. */
  onCovered?: () => void
  /** Fin de la séquence, y compris en mouvement réduit. */
  onComplete?: () => void
  className?: string
}

/** Annonce plein écran d'une manche : les volets du face-à-face se ferment, leur couture s'épaissit en bandeau. */
export function RoundIntro({
  round,
  total,
  topic,
  category,
  official,
  results,
  bonus = false,
  animated = false,
  duration = 2400,
  elapsedMs = 0,
  opened = false,
  background,
  onCovered,
  onComplete,
  className,
}: RoundIntroProps) {
  const panel = (side: 'top' | 'bottom') => animated && `jo-round-${side}${opened ? ' jo-round-opened' : ''}`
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
      {background && <div className="absolute inset-0">{background}</div>}
      {animated && <span aria-hidden className="jo-round-cover" onAnimationEnd={onCovered} />}
      <div className={cn('absolute inset-x-0 top-0 bottom-1/2 flex items-end justify-center bg-jo-surface px-4 pb-[92px]', panel('top'))}>
        <TopicChip topic={topic} category={category} official={official} />
      </div>
      <div className={cn('absolute inset-x-0 top-1/2 bottom-0 grid content-start justify-items-center gap-3 bg-jo-surface pt-[92px]', panel('bottom'))}>
        <RoundDots results={results} size={12} />
        {bonus && <BonusPill />}
      </div>
      <div className={cn('absolute inset-x-0 top-1/2 -mt-[68px] grid h-[136px] place-items-center bg-jo-accent text-jo-on-accent', animated && 'jo-round-band')}>
        <div className={cn('grid grid-cols-[auto_auto] items-center gap-4', animated && 'jo-round-stamp')}>
          <span className="jo-type-numeric-giant">{round}</span>
          <span className="grid">
            <span className="jo-type-title-2 font-bold">{t('ds.round')}</span>
            <span className="jo-type-callout font-semibold opacity-70">de {total}</span>
          </span>
        </div>
      </div>
    </div>
  )
}

function BonusPill() {
  const t = useT()
  return (
  <span className="jo-type-callout inline-flex h-8 items-center gap-2 rounded-jo-full bg-jo-warm px-4 font-bold text-jo-accent-ink ring-1 ring-jo-accent">
    <LightningIcon size={16} weight="fill" aria-hidden />
    {t('ds.bonusQuestion')}
  </span>
  )
}
