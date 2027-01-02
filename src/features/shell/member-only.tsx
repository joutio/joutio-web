import type { GuestReason } from '@joutio/client/account'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useGuest } from '@/features/me'
import { returnTo } from '@/lib/session'
import { ROUTES } from '@/shared/routes'

/** Routes fermées à un invité : la page du compte prend leur place, et la page demandée s'ouvre une fois le compte créé. */
export function MemberOnly({ reason }: { reason: GuestReason }) {
  const guest = useGuest() !== undefined
  const { pathname, search } = useLocation()
  if (!guest) return <Outlet />
  returnTo.remember(`${pathname}${search}`)
  return <Navigate to={ROUTES.account(reason)} replace />
}
