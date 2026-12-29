import { teamDossier, useQuestionReportsScreen } from '@joutio/client/workshop'
import { useState } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { QuestionReportsView, type NeighbourProps } from './question-reports-view'

function Neighbour({ questionId, children }: NeighbourProps) {
  const { topicId = '' } = useParams()
  const { data } = useQuestionReportsScreen(topicId, questionId)
  return children(data && teamDossier(data))
}

/**
 * Signalements d'un sujet, pour son équipe (`creation.md`, Signalements d'une question, `QuestionReportsScreen`) : anonymes,
 * les ouverts seuls. Depuis une notification (`?highlight=`) : feuille au cran `half`, signalement cerclé.
 */
export function QuestionReportsPage() {
  const t = useT()
  const location = useLocation()
  const { topicId = '', questionId = '' } = useParams()
  const [params] = useSearchParams()
  const fromNotifications = (location.state as { from?: string } | null)?.from === 'notifications'
  const back = useBack(ROUTES.topicModeration(topicId, 'reports'))
  const [current, setCurrent] = useState(questionId)
  const screen = useQuestionReportsScreen(topicId, current)
  return (
    <QuestionReportsView
      back={t(fromNotifications ? 'home.notifications' : 'workshop.moderation')}
      onBack={back}
      current={current}
      onSelect={setCurrent}
      dossier={screen.data && teamDossier(screen.data)}
      query={screen}
      queue={{ questions: screen.data?.queue ?? [] }}
      Neighbour={Neighbour}
      doneText={t('workshop.allDoneText')}
      highlight={params.get('highlight')}
    />
  )
}
