import { STAFF_MEDIA_SORTS, STAFF_MEDIA_SOURCES, STAFF_MEDIA_USES, type StaffMediaFilter, type StaffMediaSort } from '@joutio/client/moderation'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

const DEFAULT_SORT: StaffMediaSort = 'RECENT'

/** Filtres et tri de Modération › Médias, dans l'adresse : on les retrouve en revenant d'une image. Ils gardent la recherche (`useSearchQuery`). */
export function useMediaFilters() {
  const [params, setParams] = useSearchParams()
  const { filter, sort } = useMemo(() => {
    const uses = params.getAll('use')
    const filter: StaffMediaFilter = {
      uses: STAFF_MEDIA_USES.flatMap(({ value }) => (uses.includes(value) ? [value] : [])),
      source: STAFF_MEDIA_SOURCES.find(({ value }) => value === params.get('source'))?.value ?? 'all',
    }
    return { filter, sort: STAFF_MEDIA_SORTS.find(({ value }) => value === params.get('sort'))?.value ?? DEFAULT_SORT }
  }, [params])
  const q = params.get('q')
  const write = ({ uses, source }: StaffMediaFilter, nextSort: StaffMediaSort) =>
    setParams({ ...(q && { q }), use: [...uses], ...(source !== 'all' && { source }), ...(nextSort !== DEFAULT_SORT && { sort: nextSort }) }, { replace: true })
  return {
    filter,
    sort,
    changeFilter: (next: StaffMediaFilter) => write(next, sort),
    changeSort: (next: StaffMediaSort) => write(filter, next),
    reset: () => write({ uses: [], source: 'all' }, DEFAULT_SORT),
  }
}
