import { MODERATION_TOPIC_FILTERS, MODERATION_TOPIC_SORTS, type ModerationTopicFilter, type ModerationTopicSort } from '@joutio/client/moderation'
import type { TopicCategory } from '@joutio/client/topics'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { tokens } from '@/ui'

export type TopicFilters = {
  filter: ModerationTopicFilter
  sort: ModerationTopicSort
  categories: TopicCategory[]
}

const DEFAULTS: TopicFilters = { filter: 'official', sort: 'UPDATED', categories: [] }

/** Filtres et tri de Modération › Sujets, dans l'adresse : le retour de Mon sujet les retrouve. Un défaut n'y figure pas. */
export function useTopicFilters() {
  const [params, setParams] = useSearchParams()
  const filters = useMemo<TopicFilters>(
    () => ({
      filter: MODERATION_TOPIC_FILTERS.find(({ value }) => value === params.get('filter'))?.value ?? DEFAULTS.filter,
      sort: MODERATION_TOPIC_SORTS.find(({ value }) => value === params.get('sort'))?.value ?? DEFAULTS.sort,
      categories: (params.get('categories') ?? '').split(',').filter((code): code is TopicCategory => Object.hasOwn(tokens.category, code)),
    }),
    [params],
  )
  const change = (next: Partial<TopicFilters>) => {
    const { filter, sort, categories } = { ...filters, ...next }
    setParams(
      {
        ...(filter !== DEFAULTS.filter && { filter }),
        ...(sort !== DEFAULTS.sort && { sort }),
        ...(categories.length > 0 && { categories: categories.join(',') }),
      },
      { replace: true },
    )
  }
  return { filters, change, reset: () => change(DEFAULTS) }
}
