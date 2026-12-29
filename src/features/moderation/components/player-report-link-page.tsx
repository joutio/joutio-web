import { usePlayerReportScreen } from '@joutio/client/moderation'
import { useEffect } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { toastError } from '@/shared/error'
import { LoadingScreen } from '@/shared/loading-screen'
import { ROUTES } from '@/shared/routes'

/**
 * Joueur signalé, ouvert depuis une notification (`notifications.md` § 2) : elle ne porte que le signalement, son dossier
 * nomme le joueur et le remplace dans l'historique. Signalement effacé : retour aux notifications, sur un toast.
 */
export function PlayerReportLinkPage() {
  const location = useLocation()
  const { reportId = '' } = useParams()
  const screen = usePlayerReportScreen(reportId)
  useEffect(() => {
    if (screen.error) toastError(screen.error)
  }, [screen.error])
  if (screen.isError) return <Navigate to={ROUTES.notifications} replace />
  if (!screen.data) return <LoadingScreen />
  return <Navigate to={ROUTES.moderationPlayer(screen.data.account.userId)} replace state={location.state} />
}
