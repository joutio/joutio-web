import { cn } from '../lib/cn'

export type TimerRingProps = {
  /** Secondes restantes, calculées par l'appelant. */
  seconds: number
  /** Durée totale. */
  total: number
  /** Diamètre en px. */
  size?: number
  className?: string
}

/**
 * Petit anneau qui se vide, de la couleur du texte, devant un nombre de secondes qui porte seul l'information. Comme celui de
 * `RematchPrompt`, il vise la fin de la seconde en cours : aucun saut au tic. Mouvement réduit : saut au tic.
 */
export function TimerRing({ seconds, total, size = 16, className }: TimerRingProps) {
  const left = Math.min(1, Math.max(0, (seconds - 1) / total))
  return (
    <svg aria-hidden viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={2.5} className={cn('flex-none -rotate-90', className)}>
      <circle cx="8" cy="8" r="6.5" opacity={0.3} />
      <circle cx="8" cy="8" r="6.5" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - left} className="transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none" />
    </svg>
  )
}
