import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useDebounced } from './use-debounced'

type Options = {
  delay?: number
  /** Gardée dans l'entrée d'historique, hors de l'adresse et des journaux : la saisie peut porter une adresse e-mail. */
  hidden?: boolean
}

/**
 * Recherche d'un écran, retrouvée au rechargement et au retour : la saisie, de quoi la changer, et la recherche posée. Écrite une fois la
 * frappe posée dans `?q=`, sans nouvelle entrée d'historique ; vide, elle n'y figure pas.
 */
export function useSearchQuery({ delay, hidden = false }: Options = {}) {
  const { search, state } = useLocation()
  const navigate = useNavigate()
  const kept = hidden ? (state as { query?: string } | null)?.query : new URLSearchParams(search).get('q')
  const stored = kept ?? ''
  const [typed, setTyped] = useState(stored)
  const q = useDebounced(typed.trim(), delay)
  useEffect(() => {
    if (q === stored) return
    const params = new URLSearchParams(search)
    if (!hidden) {
      if (q === '') params.delete('q')
      else params.set('q', q)
    }
    void navigate({ search: params.toString() }, { replace: true, state: hidden ? { ...(state as object | null), query: q } : (state as unknown) })
  }, [q, stored, hidden, search, state, navigate])
  return [typed, setTyped, q] as const
}
