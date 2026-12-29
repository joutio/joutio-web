import { useSessionScreen } from '@joutio/client/account'
import { Navigate, Outlet } from 'react-router-dom'
import { ROUTES } from '@/shared/routes'

/** Écrans de Modération : un compte qui n'est pas du staff revient à l'Accueil. Le serveur juge chaque demande. */
export function StaffRoute() {
  const staff = useSessionScreen().data?.staff ?? false
  return staff ? <Outlet /> : <Navigate to={ROUTES.home} replace />
}
