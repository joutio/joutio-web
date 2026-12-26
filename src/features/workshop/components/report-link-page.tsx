import { useQuestionReportScreen } from '@joutio/client/workshop'
import { useEffect } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { LoadingScreen } from '@/shared/loading-screen'
import { ROUTES } from '@/shared/routes'
import { toastError } from '@/shared/error'

/**
 * Signalement ouvert depuis une notification (`notifications.md` § 2) : la notification ne porte que le signalement.
 * Son écran (`GET /api/screens/workshop/reports/{reportId}`) nomme le sujet et la question ; les Signalements de la
 * question le remplacent dans l'historique, le signalement mis en avant. Disparu : retour aux notifications, sur un toast.
 */
export function ReportLinkPage() {
  const location = useLocation()
  const { reportId = '' } = useParams()
  const screen = useQuestionReportScreen(reportId)
  useEffect(() => {
    if (screen.error) toastError(screen.error)
  }, [screen.error])
  if (screen.isError) return <Navigate to={ROUTES.notifications} replace />
  if (!screen.data) return <LoadingScreen />
  return <Navigate to={ROUTES.questionReports(screen.data.topic.topicId, screen.data.question.questionId, reportId)} replace state={location.state} />
}
