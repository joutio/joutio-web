import { moderationQueue, useModerationQuestionScreen, useModerationQuestionsScreen } from '@joutio/client/moderation'
import { staffDossier } from '@joutio/client/workshop'
import { useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { QuestionReportsView, type NeighbourProps } from '@/features/workshop'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useQuestionFilters } from '../hooks/use-question-filters'

function Neighbour({ questionId, children }: NeighbourProps) {
  const { data } = useModerationQuestionScreen(questionId)
  return children(data && staffDossier(data))
}

/**
 * Dossier d'une question signalée, pour le staff (`moderation.md` § 4) : l'écran Signalements de l'atelier, avec l'auteur de
 * chaque signalement, les signalements clos et le menu ⋯. La file est la liste d'où l'on vient, dans le même ordre.
 */
export function ModerationQuestionPage() {
  const t = useT()
  const navigate = useNavigate()
  const { search } = useLocation()
  const { questionId = '' } = useParams()
  const back = useBack(ROUTES.moderationQuestions)
  const { query } = useQuestionFilters()
  const list = useModerationQuestionsScreen(query)
  const screen = useModerationQuestionScreen(questionId)
  const queue = moderationQueue(list.data?.pages)

  // La suite de la liste se lit avant d'en balayer la dernière question chargée.
  const { hasNextPage, isFetching, isFetchNextPageError, fetchNextPage } = list
  const nearEnd = queue.questions.indexOf(questionId) >= queue.questions.length - 2
  useEffect(() => {
    if (nearEnd && hasNextPage && !isFetching && !isFetchNextPageError) void fetchNextPage()
  }, [nearEnd, hasNextPage, isFetching, isFetchNextPageError, fetchNextPage])

  return (
    <QuestionReportsView
      back={t('workshop.questions')}
      onBack={back}
      current={questionId}
      onSelect={(next) => void navigate({ pathname: ROUTES.moderationQuestion(next), search }, { replace: true })}
      dossier={screen.data && staffDossier(screen.data)}
      query={screen}
      queue={queue}
      Neighbour={Neighbour}
      doneText={t('moderation.queueDoneText')}
      staffActions={screen.data?.actions ?? []}
    />
  )
}
