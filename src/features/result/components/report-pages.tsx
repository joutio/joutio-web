import { useOutletContext, useParams } from 'react-router-dom'
import type { ReviewRound } from '@joutio/client/game'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { ReportPlayerScreen, ReportQuestionScreen } from './report-screens'

/**
 * Signalements depuis le résultat : des routes enfants posées au-dessus de lui, qui reste monté (page, manche affichée,
 * questions déjà signalées).
 */
export type ResultReportContext = {
  topicName: string
  rounds: readonly ReviewRound[]
  /** `null` : robot, partie annulée ou compte supprimé, rien à signaler. */
  opponent: { playerId: string; name: string } | null
  onQuestionSent: (index: number) => void
  onBlock: () => void
}

const layer = 'absolute inset-0 z-30'

export function ResultReportPlayerPage() {
  const { gameId = '' } = useParams()
  const t = useT()
  const back = useBack(ROUTES.result(gameId))
  const { topicName, opponent, onBlock } = useOutletContext<ResultReportContext>()
  if (!opponent) return null
  return (
    <div className={layer}>
      <ReportPlayerScreen back={t('result.details')} onClose={back} playerId={opponent.playerId} name={opponent.name} gameId={gameId} subtitle={t('result.reportContext', { topic: topicName })} onBlock={onBlock} />
    </div>
  )
}

export function ResultReportQuestionPage() {
  const { gameId = '', index: routeIndex = '' } = useParams()
  const t = useT()
  const back = useBack(ROUTES.result(gameId))
  const { rounds, onQuestionSent } = useOutletContext<ResultReportContext>()
  const index = Number(routeIndex)
  const round = rounds[index]
  if (!round) return null
  return (
    <div className={layer}>
      <ReportQuestionScreen
        onClose={back}
        questionId={round.question.questionId ?? null}
        gameId={gameId}
        hasImage={Boolean(round.question.imageUrl)}
        subtitle={t('result.questionOf', { index: index + 1, total: rounds.length })}
        onSent={() => onQuestionSent(index)}
      />
    </div>
  )
}
