import { useSessionScreen } from '@joutio/client/account'
import { useRealtime } from '@joutio/client/core'
import { useQuickMatch } from '@joutio/client/home'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { returnTo, selectStatus, useSessionStore } from '@/lib/session'
import { BootError } from '@/shared/boot-error'
import { LoadingScreen } from '@/shared/loading-screen'
import { VersusTransitionHost } from '@/features/duel'
import { SearchTransitionHost } from '@/features/play'
import { ConnectionBanner } from './connection-banner'

/** App connectée : sans session, retour sur `/welcome` ; la page demandée est rouverte ensuite. */
export function AuthenticatedLayout() {
  const status = useSessionStore(selectStatus)
  const location = useLocation()

  if (status === 'loading') return <LoadingScreen />
  if (status !== 'authenticated') {
    returnTo.remember(`${location.pathname}${location.search}`)
    return <Navigate to="/welcome" replace />
  }
  return <Member />
}

/** Sous session : le fil du joueur fait relire les écrans qu'il concerne ; l'écran d'entrée ouvre l'app. */
function Member() {
  // Partant, le joueur est prévenu sur l'onglet caché : la connexion reste ouverte.
  useRealtime({ background: useQuickMatch()?.ready })
  const session = useSessionScreen()

  if (!session.data) return session.isError ? <BootError error={session.error} onRetry={() => void session.refetch()} retrying={session.isFetching} /> : <LoadingScreen />
  return (
    <ConnectionBanner>
      <Outlet />
      <SearchTransitionHost />
      <VersusTransitionHost />
    </ConnectionBanner>
  )
}
