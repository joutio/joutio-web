import {
  MODERATION_PLAYER_REASONS,
  MODERATION_PLAYER_REPORTS,
  MODERATION_PLAYER_SORTS,
  MODERATION_PLAYER_STATES,
  NO_MODERATION_PLAYER_FILTER,
  type ModerationPlayerFilter,
  type ModerationPlayerSort,
} from '@joutio/client/moderation'
import { useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'

const DEFAULT_SORT: ModerationPlayerSort = 'RECENT'

/**
 * Filtres et tri de Modération › Joueurs, dans l'adresse : on les retrouve en revenant d'un dossier. Un réglage de départ n'y
 * figure pas, la recherche non plus : elle peut porter une adresse e-mail et reste dans l'entrée d'historique (`useSearchQuery`).
 */
export function usePlayerFilters() {
  const [params, setParams] = useSearchParams()
  const state = useLocation().state as unknown
  const { filter, sort } = useMemo(() => {
    const reasons = params.get('reasons')?.split(',') ?? []
    const filter: ModerationPlayerFilter = {
      reports: MODERATION_PLAYER_REPORTS.find(({ value }) => value === params.get('reports'))?.value ?? NO_MODERATION_PLAYER_FILTER.reports,
      reasons: MODERATION_PLAYER_REASONS.filter((reason) => reasons.includes(reason)),
      state: MODERATION_PLAYER_STATES.find(({ value }) => value === params.get('state'))?.value ?? NO_MODERATION_PLAYER_FILTER.state,
      premium: params.has('premium'),
      staff: params.has('staff'),
    }
    return { filter, sort: MODERATION_PLAYER_SORTS.find(({ value }) => value === params.get('sort'))?.value ?? DEFAULT_SORT }
  }, [params])
  const write = (next: ModerationPlayerFilter, nextSort: ModerationPlayerSort) =>
    setParams(
      {
        ...(next.reports !== NO_MODERATION_PLAYER_FILTER.reports && { reports: next.reports }),
        ...(next.reasons.length > 0 && { reasons: next.reasons.join(',') }),
        ...(next.state !== NO_MODERATION_PLAYER_FILTER.state && { state: next.state }),
        ...(next.premium && { premium: '1' }),
        ...(next.staff && { staff: '1' }),
        ...(nextSort !== DEFAULT_SORT && { sort: nextSort }),
      },
      { replace: true, state },
    )
  return {
    filter,
    sort,
    changeFilter: (next: ModerationPlayerFilter) => write(next, sort),
    changeSort: (next: ModerationPlayerSort) => write(filter, next),
    reset: () => write(NO_MODERATION_PLAYER_FILTER, DEFAULT_SORT),
  }
}
