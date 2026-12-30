import { ArrowsDownUpIcon } from '@phosphor-icons/react'
import { useT } from '@/lib/i18n'
import { cn } from '../lib/cn'
import { Chip } from '../atoms/chip'
import { CountBadge } from '../atoms/count-badge'

export type ListSummaryProps = {
  /** Total après filtres, déjà composé (« 42 parties »). */
  count: string
  /** Libellé du tri choisi. */
  sort: string
  /** Filtres actifs, quand la feuille du tri porte aussi les filtres : leur nombre reste visible sur le bouton. */
  filters?: number
  onSort?: () => void
  className?: string
}

/** Ligne au-dessus d'une liste paginée : le total à gauche, le bouton de tri à droite. */
export function ListSummary({ count, sort, filters, onSort, className }: ListSummaryProps) {
  const t = useT()
  const active = filters ? t(filters > 1 ? 'ds.filtersMany' : 'ds.filtersOne', { count: filters }) : ''
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <span className="jo-type-callout min-w-0 truncate text-jo-muted">{count}</span>
      <Chip icon={ArrowsDownUpIcon} aria-haspopup="dialog" aria-label={filters === undefined ? undefined : [t('ds.sortAndFilter', { sort }), active].filter(Boolean).join(', ')} onClick={onSort}>
        {sort}
        <CountBadge count={filters ?? 0} />
      </Chip>
    </div>
  )
}
