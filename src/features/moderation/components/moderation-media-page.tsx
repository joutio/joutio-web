import { contentOfPages } from '@joutio/client/core'
import { NO_STAFF_MEDIA_FILTER, STAFF_MEDIA_ORIGINS, STAFF_MEDIA_SORTS, staffMediaFilterCount, staffMediaLabel, staffMediaQuery, staffMediaSummary, useStaffMediaScreen } from '@joutio/client/moderation'
import { ArrowsDownUpIcon, EyeSlashIcon, ImagesIcon, MagnifyingGlassIcon, SlidersHorizontalIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useDebounced } from '@/shared/use-debounced'
import { useStickyAnchor } from '@/shared/use-sticky-anchor'
import { Button, Chip, EmptyState, FeedFooter, IconButton, ListRow, MobileSheet, Screen, SearchField, Skeleton } from '@/ui'
import { useMediaFilters } from '../hooks/use-media-filters'
import { MediaFiltersForm } from './media-filters-form'

/** Modération › Médias (`design/specs/screens/moderation.md` § 7) : toutes les images stockées ; recherche, filtres et tri se cumulent. */
export function ModerationMediaPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const back = useBack(ROUTES.moderation)
  const [typed, setTyped] = useState('')
  const q = useDebounced(typed.trim())
  const { filter, sort, changeFilter, changeSort, reset } = useMediaFilters()
  const [sheetOpen, setSheetOpen] = useState(false)
  const { anchor, toThreshold } = useStickyAnchor()
  useEffect(toThreshold, [q, filter, sort, toThreshold])
  const list = useStaffMediaScreen({ ...(q && { q }), ...staffMediaQuery(filter), sort })
  // Un échec de chargement ou de rafraîchissement remplace la liste ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Un envoi entre deux pages décale la suivante : une seule ligne par image.
  const images = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page.media).map((image) => [image.key, image])).values()], [list.data])
  const count = failed ? 0 : (list.data?.pages[0]?.media.totalElements ?? 0)
  const countLabel = t(count > 1 ? 'moderation.mediaMany' : 'moderation.mediaOne', { count })
  const active = staffMediaFilterCount(filter)

  const content = () => {
    if (list.isPending)
      return (
        <div className="grid gap-3 px-4 pt-1 pb-8" aria-label={t('common.loading')}>
          {Array.from({ length: 8 }, (_, index) => (
            <Skeleton key={index} shape="row" />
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
      <div className="px-4 pt-1 pb-8">
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          {images.map((image, index) => (
            <ListRow
              key={image.key}
              leading={<img src={image.url} alt="" loading="lazy" className="size-11 rounded-jo-md bg-jo-raised object-cover" />}
              label={staffMediaLabel(image, t)}
              truncate
              sub={staffMediaSummary(image, t, language)}
              onClick={() => void navigate(ROUTES.moderationMediaObject(image.key))}
              last={index === images.length - 1}
            />
          ))}
        </div>
        <FeedFooter {...feedFooterProps(list)} endLabel={t('moderation.mediaEnd')} />
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.title')}
      title={t('moderation.media')}
      onBack={back}
      intro={<div ref={anchor} />}
      sticky={
        <div className="jo-search-row px-4 py-2">
          <SearchField value={typed} onChange={setTyped} placeholder={t('moderation.mediaSearch')} label={t('moderation.mediaSearchLabel')} onCancel={() => setTyped('')} />
          <div className="jo-search-aside">
            <IconButton icon={SlidersHorizontalIcon} label={t('topics.filters')} variant="gray" tone="neutral" badge={active || undefined} onClick={() => setSheetOpen(true)} />
          </div>
        </div>
      }
      overlay={
        <MobileSheet
          open={sheetOpen}
          onClose={() => setSheetOpen(false)}
          title={t('topics.filters')}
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
      <div className="jo-no-scrollbar -my-1.5 flex flex-none gap-2 overflow-x-auto overscroll-x-contain px-4 py-1.5">
        <Chip selected={active === 0} className="flex-none" onClick={() => changeFilter(NO_STAFF_MEDIA_FILTER)}>
          {t('moderation.mediaAll')}
        </Chip>
        {STAFF_MEDIA_ORIGINS.slice(1).map(({ value, label }) => (
          <Chip key={value} selected={filter.origin === value} className="flex-none" onClick={() => changeFilter({ ...filter, origin: filter.origin === value ? 'all' : value })}>
            {t(label)}
          </Chip>
        ))}
        <Chip icon={EyeSlashIcon} selected={filter.usage === 'unused'} className="flex-none" onClick={() => changeFilter({ ...filter, usage: filter.usage === 'unused' ? 'all' : 'unused' })}>
          {t('moderation.mediaNowhere')}
        </Chip>
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pt-2 pb-3">
        <span className="jo-type-callout text-jo-muted">{countLabel}</span>
        <Chip icon={ArrowsDownUpIcon} className="flex-none" onClick={() => setSheetOpen(true)}>
          {t(STAFF_MEDIA_SORTS.find(({ value }) => value === sort)?.label ?? 'moderation.mediaSortRecent')}
        </Chip>
      </div>
      {content()}
    </Screen>
  )
}
