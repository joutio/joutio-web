import { CaretDownIcon, CircleNotchIcon, CloudSlashIcon, LightningIcon } from '@phosphor-icons/react'
import { formatNumber } from '@joutio/client/core/i18n'
import { useLanguageStore, useT } from '@/lib/i18n'
import { Button } from '../atoms/button'
import { END_ROW, EndRow } from '../atoms/end-row'
import { cn } from '../lib/cn'

export type FeedFooterState = 'more' | 'loading' | 'error' | 'end'

export type FeedFooterProps = {
  state: FeedFooterState
  /** Pages affichées : la fin n'apparaît qu'après au moins une page tirée en plus (`pages > 1`). */
  pages: number
  /** Éléments pas encore chargés. Absent : « Charger la suite ». */
  remaining?: number
  onLoadMore?: () => void
  onRetry?: () => void
  /** Message de fin de liste. */
  endLabel?: string
  className?: string
}

/**
 * Pied d'une liste paginée, dans le flux. Ses quatre états ont la même hauteur : la liste ne saute pas de l'un à l'autre, et les
 * éléments déjà chargés restent visibles quand la page suivante échoue.
 */
export function FeedFooter({ state, pages, remaining = 0, onLoadMore, onRetry, endLabel, className }: FeedFooterProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  if (state === 'end' && pages <= 1) return null

  return (
    <div className={className}>
      {state === 'more' && <EndRow label={remaining > 0 ? t('ds.remaining', { count: formatNumber(remaining, language) }) : t('ds.loadMore')} icon={CaretDownIcon} onClick={onLoadMore} />}
      {state === 'loading' && (
        <div role="status" aria-label={t('ds.loadingMore')} className={cn(END_ROW, 'justify-center text-jo-muted')}>
          <CircleNotchIcon size={20} className="jo-spin" aria-hidden />
        </div>
      )}
      {state === 'error' && (
        <div role="alert" className={cn(END_ROW, 'gap-3 py-2 pr-3 pl-2')}>
          <span aria-hidden className="grid size-10 flex-none place-items-center rounded-jo-full bg-jo-wrong/16 text-jo-wrong">
            <CloudSlashIcon size={20} weight="fill" />
          </span>
          <span className="grid min-w-0 flex-1">
            <strong className="truncate font-semibold">{t('ds.loadMoreFailed')}</strong>
            <span className="jo-type-caption truncate text-jo-muted">{t('ds.loadMoreFailedText')}</span>
          </span>
          <Button variant="filled" tone="neutral" size="S" className="flex-none" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        </div>
      )}
      {state === 'end' && (
        <div className="grid min-h-14 content-center justify-items-center gap-1 text-jo-muted">
          <span aria-hidden className="flex w-full max-w-[240px] items-center gap-3">
            <span className="h-px flex-1 bg-linear-to-r from-transparent to-jo-border" />
            <LightningIcon size={16} weight="fill" className="text-jo-accent" />
            <span className="h-px flex-1 bg-linear-to-l from-transparent to-jo-border" />
          </span>
          <span className="jo-type-caption text-center text-pretty">{endLabel ?? t('ds.allSeen')}</span>
        </div>
      )}
    </div>
  )
}
