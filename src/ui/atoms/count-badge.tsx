import { cn } from '../lib/cn'

export type CountBadgeProps = {
  /** Absente à 0. */
  count: number
  /** `accent` : ce qui attend. `wrong` : des signalements, pour le staff seulement. */
  tone?: 'accent' | 'wrong'
  /** Au-delà, « 9+ » ou « 99+ ». */
  max?: 9 | 99
  /** Posée à cheval sur un visuel : cernée de 2 px du fond de l'écran. */
  outlined?: boolean
  /** Lu à la place du nombre par un lecteur d'écran (« 3 à traiter »). */
  label?: string
  /** Placement seulement. */
  className?: string
}

/**
 * Pastille de comptage, la seule du design system : cloche, onglets, barre du bas, lignes et vignettes. Le nombre est centré
 * sur la hauteur de ses chiffres (`text-box`), pas sur celle de la ligne, qui le ferait paraître trop bas.
 */
export function CountBadge({ count, tone = 'accent', max = 9, outlined = false, label, className }: CountBadgeProps) {
  if (count <= 0) return null
  return (
    <span
      className={cn(
        'jo-type-caption inline-flex h-[18px] min-w-[18px] flex-none items-center justify-center rounded-jo-full px-1 font-semibold whitespace-nowrap',
        tone === 'wrong' ? 'bg-jo-wrong text-jo-on-wrong' : 'bg-jo-accent text-jo-on-accent',
        outlined && 'ring-2 ring-jo-bg',
        className,
      )}
    >
      <span aria-hidden={label ? true : undefined} className="block [text-box:trim-both_cap_alphabetic]">{count > max ? `${max}+` : count}</span>
      {label && <span className="sr-only">{label}</span>}
    </span>
  )
}
