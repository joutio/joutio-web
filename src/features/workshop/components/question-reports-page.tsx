import { useSessionScreen } from '@joutio/client/account'
import { useModerationQuestionScreen } from '@joutio/client/moderation'
import { staffDossier, teamDossier, useQuestionReportsScreen } from '@joutio/client/workshop'
import { useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { QuestionReportsView, type NeighbourProps, type QuestionReportsViewProps } from './question-reports-view'

type ReportsProps = Pick<QuestionReportsViewProps, 'back' | 'onBack' | 'current' | 'onSelect' | 'doneText' | 'highlight'>

function TeamNeighbour({ questionId, children }: NeighbourProps) {
  const { topicId = '' } = useParams()
  const { data } = useQuestionReportsScreen(topicId, questionId)
  return children(data && teamDossier(data))
}

/** Pour l'équipe du sujet (`QuestionReportsScreen`) : anonymes, les ouverts seuls. */
function TeamReports(view: ReportsProps) {
  const { topicId = '' } = useParams()
  const screen = useQuestionReportsScreen(topicId, view.current)
  return <QuestionReportsView {...view} dossier={screen.data && teamDossier(screen.data)} query={screen} queue={{ questions: screen.data?.queue ?? [] }} Neighbour={TeamNeighbour} />
}

function StaffNeighbour({ questionId, children }: NeighbourProps) {
  const { data } = useModerationQuestionScreen(questionId)
  return children(data && staffDossier(data))
}

/** Pour le staff (`moderation.md` § 4, `StaffQuestionScreen`) : les auteurs, les signalements clos et le menu ⋯. */
function StaffReports(view: ReportsProps) {
  const screen = useModerationQuestionScreen(view.current)
  return (
    <QuestionReportsView
      {...view}
      dossier={screen.data && staffDossier(screen.data)}
      query={screen}
      queue={{ questions: screen.data?.queue ?? [] }}
      Neighbour={StaffNeighbour}
      staffActions={screen.data?.actions ?? []}
    />
  )
}

/**
 * Signalements d'une question d'un sujet (`creation.md`, Signalements d'une question) : le staff et l'équipe n'en lisent pas
 * le même dossier. Depuis une notification (`?highlight=`) : feuille au cran `half`, signalement cerclé.
 */
export function QuestionReportsPage() {
  const t = useT()
  const location = useLocation()
  const { topicId = '', questionId = '' } = useParams()
  const [params] = useSearchParams()
  const fromNotifications = (location.state as { from?: string } | null)?.from === 'notifications'
  const back = useBack(ROUTES.topicModeration(topicId, 'reports'))
  const [current, setCurrent] = useState(questionId)
  const staff = useSessionScreen().data?.staff ?? false
  const Reports = staff ? StaffReports : TeamReports
  return (
    <Reports
      back={t(fromNotifications ? 'home.notifications' : 'workshop.moderation')}
      onBack={back}
      current={current}
      onSelect={setCurrent}
      doneText={t('workshop.allDoneText')}
      highlight={params.get('highlight')}
    />
  )
}
