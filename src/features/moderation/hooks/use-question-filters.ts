import { MODERATION_QUESTION_FILTERS, MODERATION_QUESTION_SORTS, type ModerationQuestionFilter, type ModerationQuestionSort } from '@joutio/client/moderation'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

export type QuestionFilters = { filter: ModerationQuestionFilter; sort: ModerationQuestionSort }

const DEFAULTS: QuestionFilters = { filter: 'todo', sort: 'RECENT_REPORT' }

/**
 * Filtre et tri de Modération › Questions, dans l'adresse : le dossier d'une question les reprend pour balayer la même
 * liste. Un défaut n'y figure pas. `query` : ce qu'ils demandent au serveur.
 */
export function useQuestionFilters() {
  const [params, setParams] = useSearchParams()
  const { filters, query } = useMemo(() => {
    const filter = MODERATION_QUESTION_FILTERS.find(({ value }) => value === params.get('filter'))
    const sort = MODERATION_QUESTION_SORTS.find(({ value }) => value === params.get('sort'))?.value ?? DEFAULTS.sort
    return {
      filters: { filter: filter?.value ?? DEFAULTS.filter, sort },
      query: { ...(filter ?? MODERATION_QUESTION_FILTERS[0])?.query, sort },
    }
  }, [params])
  const change = (next: Partial<QuestionFilters>) => {
    const { filter, sort } = { ...filters, ...next }
    setParams({ ...(filter !== DEFAULTS.filter && { filter }), ...(sort !== DEFAULTS.sort && { sort }) }, { replace: true })
  }
  return { filters, query, change }
}
