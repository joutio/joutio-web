import type { Icon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'

/** Gabarit commun à toutes les fins de liste : rien ne bouge quand l'une remplace l'autre. */
export const END_ROW = 'jo-type-callout flex min-h-14 w-full items-center rounded-jo-lg bg-jo-raised'

export type EndRowProps = {
  label: string
  icon: Icon
  /** Ouvre une page : libellé à gauche et icône au bord droit, comme une ligne. Sinon centrés, la suite arrive sur place. */
  opens?: boolean
  /** Dernière ligne d'une carte qui existe déjà : sans fond à elle. */
  attached?: boolean
  onClick?: () => void
}

/** Ce qui se touche au bout d'une liste (`SeeAllRow`, `FeedFooter`). */
export function EndRow({ label, icon: IconComponent, opens = false, attached = false, onClick }: EndRowProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        END_ROW,
        'jo-transition jo-focus-inset cursor-pointer gap-1.5 px-4 font-semibold text-jo-text jo-pressed:brightness-95',
        opens ? 'justify-between text-left' : 'justify-center',
        attached && 'rounded-none bg-transparent jo-pressed:bg-jo-hover',
      )}
    >
      {label}
      <IconComponent size={16} weight="bold" className="text-jo-muted" aria-hidden />
    </button>
  )
}
