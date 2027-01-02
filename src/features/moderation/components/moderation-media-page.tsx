import { contentOfPages } from '@joutio/client/core'
import { STAFF_MEDIA_SORTS, staffMediaDate, staffMediaFilterCount, staffMediaLabel, staffMediaPurge, staffMediaPurgeable, staffMediaQuery, staffMediaSize, staffMediaUnused, usePurgeStaffMedia, useStaffMediaScreen, useStaffMediaStats } from '@joutio/client/moderation'
import { ImagesIcon, MagnifyingGlassIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { errorText, toastError } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { pageSizeFor, TILE_GRID, useGridColumns } from '@/shared/tile-grid'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { useSearchQuery } from '@/shared/use-search-query'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import { BottomActions, Button, EmptyState, FeedFooter, ListSummary, MediaTile, MobileSheet, Screen, Skeleton } from '@/ui'
import { useMediaFilters } from '../hooks/use-media-filters'
import { MediaFiltersForm } from './media-filters-form'

/** Modération › Médias (`design/specs/screens/moderation.md` § 7) : toutes les images stockées ; recherche, filtres et tri se cumulent. */
export function ModerationMediaPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const back = useBack(ROUTES.moderation)
  const [typed, setTyped, q] = useSearchQuery()
  const { filter, sort, changeFilter, changeSort, reset } = useMediaFilters()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [q, filter, sort, toThreshold])
  const container = useRef<HTMLDivElement>(null)
  const columns = useGridColumns(container)
  const list = useStaffMediaScreen({ ...(q && { q }), ...staffMediaQuery(filter), sort, size: pageSizeFor(columns) })
  // Un échec de chargement ou de rafraîchissement remplace la liste ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Un envoi entre deux pages décale la suivante : une seule vignette par image.
  const images = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page.media).map((image) => [image.key, image])).values()], [list.data])
  const count = failed ? 0 : (list.data?.pages[0]?.media.totalElements ?? 0)
  const countLabel = t(count > 1 ? 'moderation.mediaMany' : 'moderation.mediaOne', { count })
  const active = staffMediaFilterCount(filter)
  const storage = useStaffMediaStats().data
  const purgeable = storage ? staffMediaPurgeable(storage) : 0
  const purge = usePurgeStaffMedia()
  const purging = staffMediaPurge(purgeable, t)
  const confirmPurge = () =>
    showDialog({
      title: purging.title,
      message: purging.message,
      tone: 'danger',
      icon: TrashIcon,
      actions: [
        { label: purging.confirm, variant: 'filled', tone: 'destructive', onClick: () => purge.mutate(undefined, { onSuccess: () => toast.success(purging.done), onError: (error) => toastError(error) }) },
        { label: t('topic.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  const content = () => {
    if (list.isPending)
      return (
        <div className={`${TILE_GRID} pt-1 pb-8`} aria-label={t('common.loading')}>
          {Array.from({ length: columns * 4 }, (_, index) => (
            <div key={index} className="grid gap-2">
              <Skeleton shape="card" className="aspect-square h-auto w-full rounded-jo-md" />
              <Skeleton width="70%" />
            </div>
          ))}
        </div>
      )
    if (failed)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.mediaError')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (images.length === 0)
      return q === '' && active === 0 ? (
        <EmptyState className="flex-1" icon={ImagesIcon} title={t('moderation.mediaEmpty')} />
      ) : (
        <EmptyState
          className="flex-1"
          icon={MagnifyingGlassIcon}
          title={t('moderation.mediaNotFound')}
          description={t('moderation.mediaNotFoundText')}
          action={
            <Button
              onClick={() => {
                reset()
                setTyped('')
              }}
            >
              {t('topics.reset')}
            </Button>
          }
        />
      )
    return (
      <div className={`${TILE_GRID} pt-1 pb-8`}>
        {images.map((image) => (
          <MediaTile
            key={image.key}
            src={image.url}
            label={staffMediaLabel(image, t)}
            sub={sort === 'HEAVIEST' ? staffMediaSize(image.sizeBytes, t, language) : staffMediaDate(image, language)}
            unused={staffMediaUnused(image)}
            onClick={() => void navigate(ROUTES.moderationMediaObject(image.key))}
          />
        ))}
        <div className="col-span-full">
          <FeedFooter {...feedFooterProps(list, (page) => page.media)} endLabel={t('moderation.mediaEnd')} />
        </div>
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.title')}
      title={t('moderation.media')}
      onBack={back}
      intro={<div ref={anchor} />}
      search={{ value: typed, onChange: setTyped, placeholder: t('moderation.mediaSearch'), label: t('moderation.mediaSearchLabel'), filter: { label: t('workshop.sortAndFilter'), badge: active, onClick: () => setSheetOpen(true) } }}
      bottomBar={
        purgeable > 0 && (
          <BottomActions>
            <Button full size="L" variant="tinted" tone="destructive" icon={TrashIcon} loading={purge.isPending} onClick={confirmPurge}>
              {purging.action}
            </Button>
          </BottomActions>
        )
      }
      overlay={
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t('workshop.sortAndFilter')}
          footer={
            <Button full onClick={() => setSheetOpen(false)}>
              {t('topics.show', { count: countLabel })}
            </Button>
          }
          action={
            <Button variant="plain" size="S" onClick={reset}>
              {t('topics.reset')}
            </Button>
          }
        >
          <MediaFiltersForm filter={filter} onFilter={changeFilter} sort={sort} onSort={changeSort} />
        </MobileSheet>
      }
    >
      <ListSummary count={countLabel} sort={t(STAFF_MEDIA_SORTS.find(({ value }) => value === sort)?.label ?? 'moderation.mediaSortRecent')} filters={active} onSort={() => setSheetOpen(true)} className="px-4 pt-2 pb-3" />
      <div ref={container} className="flex flex-1 flex-col">
        {content()}
      </div>
    </Screen>
  )
}
