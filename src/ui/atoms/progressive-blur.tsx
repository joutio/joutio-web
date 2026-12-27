import type { Ref } from 'react'
import { cn } from '../lib/cn'

export type ProgressiveBlurProps = {
  /** Posé par `useScrollEdge`, qui écrit la hauteur, le fondu et l'apparition. */
  ref?: Ref<HTMLDivElement>
  className?: string
}

/**
 * Flou progressif sous une barre du haut, sans filet : un flou et un voile du fond, pleins en haut et fondus vers le bas.
 * C'est le bord « soft » de `ProgressiveBlurView` (`expo-backdrop`, mobile), dessiné en CSS avec les mêmes réglages.
 * Invisible tant qu'aucun contenu n'est passé dessous. Ne capte aucun toucher.
 */
export function ProgressiveBlur({ ref, className }: ProgressiveBlurProps) {
  return (
    <div ref={ref} aria-hidden className={cn('jo-progressive-blur pointer-events-none absolute inset-x-0 top-0', className)}>
      <div className="jo-progressive-blur-filter absolute inset-0" />
      <div className="jo-progressive-blur-wash absolute inset-0" />
    </div>
  )
}
