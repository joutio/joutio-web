import { useSessionScreen, type GuestReason } from '@joutio/client/account'
import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { returnTo } from '@/lib/session'
import { ROUTES } from '@/shared/routes'

/**
 * Pour un invité, ouvre la page du compte avec ce qu'il voulait faire ; il revient ensuite sur l'écran en cours. `undefined` : le joueur a
 * un compte.
 */
export function useGuest(): ((reason: GuestReason) => void) | undefined {
  const guest = useSessionScreen().data?.guest ?? false
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const ask = useCallback(
    (reason: GuestReason) => {
      returnTo.remember(`${pathname}${search}`)
      void navigate(ROUTES.account(reason))
    },
    [navigate, pathname, search],
  )
  return guest ? ask : undefined
}
