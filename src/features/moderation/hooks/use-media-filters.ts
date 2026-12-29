import { NO_STAFF_MEDIA_FILTER, STAFF_MEDIA_ORIGINS, STAFF_MEDIA_SORTS, STAFF_MEDIA_USAGES, type StaffMediaFilter, type StaffMediaSort } from '@joutio/client/moderation'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

const DEFAULT_SORT: StaffMediaSort = 'RECENT'

/** Filtres et tri de Modération › Médias, dans l'adresse : on les retrouve en revenant d'une image. La recherche n'y figure pas. */
export function useMediaFilters() {
  const [params, setParams] = useSearchParams()
  const { filter, sort } = useMemo(() => {
    const filter: StaffMediaFilter = {
      origin: STAFF_MEDIA_ORIGINS.find(({ value }) => value === params.get('origin'))?.value ?? NO_STAFF_MEDIA_FILTER.origin,
      usage: STAFF_MEDIA_USAGES.find(({ value }) => value === params.get('usage'))?.value ?? NO_STAFF_MEDIA_FILTER.usage,
      deletedUploader: params.has('deleted'),
    }
    return { filter, sort: STAFF_MEDIA_SORTS.find(({ value }) => value === params.get('sort'))?.value ?? DEFAULT_SORT }
  }, [params])
  const write = (next: StaffMediaFilter, nextSort: StaffMediaSort) =>
    setParams(
      {
        ...(next.origin !== NO_STAFF_MEDIA_FILTER.origin && { origin: next.origin }),
        ...(next.usage !== NO_STAFF_MEDIA_FILTER.usage && { usage: next.usage }),
        ...(next.deletedUploader && { deleted: '1' }),
        ...(nextSort !== DEFAULT_SORT && { sort: nextSort }),
      },
      { replace: true },
    )
  return {
    filter,
    sort,
    changeFilter: (next: StaffMediaFilter) => write(next, sort),
    changeSort: (next: StaffMediaSort) => write(filter, next),
    reset: () => write(NO_STAFF_MEDIA_FILTER, DEFAULT_SORT),
  }
}
