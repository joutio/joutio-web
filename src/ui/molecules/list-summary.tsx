import { ArrowsDownUpIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { Chip } from '../atoms/chip.tsx'

export type ListSummaryProps = {
  /** Total après filtres, déjà composé (« 42 parties »). */
  count: string
  /** Libellé du tri choisi. */
  sort: string
  onSort?: () => void
  className?: string
}

/** Ligne au-dessus d'une liste paginée : le total à gauche, le bouton de tri à droite. */
export function ListSummary({ count, sort, onSort, className }: ListSummaryProps) {
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <span className="jo-type-callout min-w-0 truncate text-jo-muted">{count}</span>
      <Chip icon={ArrowsDownUpIcon} aria-haspopup="dialog" onClick={onSort}>
        {sort}
      </Chip>
    </div>
  )
}
