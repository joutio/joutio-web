import { NO_STAFF_TOPIC_FILTER, STAFF_TOPIC_STATES, type StaffTopicFilter } from '@joutio/client/topics'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/**
 * Filtres du staff de l'onglet Sujets, dans l'adresse : le retour d'un sujet les retrouve. Un réglage de départ n'y figure pas ;
 * la recherche (`useSearchQuery`) y reste.
 */
export function useStaffFilter() {
  const [params, setParams] = useSearchParams()
  const filter = useMemo<StaffTopicFilter>(
    () => ({
      todo: params.has('todo'),
      reported: params.has('reported'),
      official: params.has('official'),
      state: STAFF_TOPIC_STATES.find(({ value }) => value === params.get('state'))?.value ?? NO_STAFF_TOPIC_FILTER.state,
    }),
    [params],
  )
  const q = params.get('q')
  const change = ({ todo, reported, official, state }: StaffTopicFilter) =>
    setParams({ ...(q && { q }), ...(todo && { todo: '1' }), ...(reported && { reported: '1' }), ...(official && { official: '1' }), ...(state !== NO_STAFF_TOPIC_FILTER.state && { state }) }, { replace: true })
  return { filter, change }
}
