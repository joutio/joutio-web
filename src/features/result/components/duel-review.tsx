import type { AnswerView, QuestionChoice, ReviewRound } from '@joutio/client/game'
import { CheckIcon, FlagIcon, ListChecksIcon } from '@phosphor-icons/react'
import { useEffect, useMemo, useState } from 'react'
import { useT } from '@/lib/i18n'
import { AnswerTimingRow, Button, EmptyState, QuestionBlock, RoundReviewTabs, TabsScrollView, type AnswerCardProps, type ReviewAnswer } from '@/ui'

const answerOf = (answer: AnswerView | null): ReviewAnswer => {
  if (!answer?.choice) return 'none'
  return answer.correct ? 'correct' : 'wrong'
}

type PageProps = { round: ReviewRound; myName: string; opponentName: string }

/**
 * Une manche rejouée : qui a répondu, en combien de temps, puis la question avec les mêmes ratios que le duel (image
 * réduite à la place disponible, réponses en 2 × 2), comme le lab et le mobile. Pseudonymes, jamais « toi ».
 */
function ReviewPage({ round, myName, opponentName }: PageProps) {
  const { text, answers, imageUrl, imageAlt } = round.question
  const mine = round.myAnswer?.choice ? round.myAnswer : undefined
  const theirs = round.opponentAnswer?.choice ? round.opponentAnswer : undefined
  const first = mine && (!theirs || mine.timeMs <= theirs.timeMs) ? 'me' : theirs ? 'opponent' : undefined
  const cards: AnswerCardProps[] = (Object.keys(answers) as QuestionChoice[])
    .sort()
    .map((choice) => {
      const isMine = mine?.choice === choice
      const isTheirs = theirs?.choice === choice
      return {
        label: answers[choice] ?? '',
        state: choice === round.correctAnswer ? 'correct' : isMine || isTheirs ? 'wrong' : 'unchosen',
        notch: isMine && isTheirs ? 'both' : isMine ? 'me' : isTheirs ? 'opp' : 'none',
      }
    })
  return (
    <div className="flex h-full flex-col gap-3 px-4">
      <AnswerTimingRow
        first={first}
        me={{ name: myName, seconds: mine ? mine.timeMs / 1000 : undefined, points: mine?.points ?? 0 }}
        opponent={{ name: opponentName, seconds: theirs ? theirs.timeMs / 1000 : undefined, points: theirs?.points ?? 0 }}
      />
      <div className="min-h-0 flex-1">
        <QuestionBlock text={text} image={imageUrl ?? undefined} imageAlt={imageAlt ?? undefined} layout="2x2" answers={cards} />
      </div>
    </div>
  )
}

export type DuelReviewProps = {
  /** Les manches closes, dans l'ordre (`ResultScreen.rounds`). */
  rounds: readonly ReviewRound[]
  myName: string
  opponentName: string
  /** Remonte au résultat (miroir du bandeau « Détails du duel »). */
  /** Manches déjà signalées (indices). */
  reported: readonly number[]
  /** Ouvre le signalement de la manche affichée : la feuille vit hors du pager, qui est translaté. */
  onReport: (round: ReviewRound, index: number, count: number) => void
  /** Écran court : onglets de manche sans les points (`RoundReviewTabs`). */
  compact?: boolean
}

/**
 * Détails du duel (`resultat.md` § 6) : seconde page verticale du résultat, comme `joutio-mobile` (écart assumé avec
 * la feuille du lab). Miroir (caret seul), titre, onglets des manches, page par manche à balayer (défilement natif
 * aimanté, comme le lab),
 * flèches et points, « Signaler la question » (aussi à l'entraînement). Montée avec le résultat : la manche consultée
 * est gardée d'une page à l'autre et les images sont préchargées.
 */
export function DuelReview({ rounds, myName, opponentName, reported, onReport, compact = false }: DuelReviewProps) {
  const t = useT()
  const [index, setIndex] = useState(0)

  useEffect(() => {
    for (const url of new Set(rounds.map((round) => round.question.imageUrl).filter(Boolean))) {
      const image = new Image()
      image.src = url as string
    }
  }, [rounds])

  const pages = useMemo(
    () =>
      rounds.map((item, page) => ({
        value: String(page),
        content: <ReviewPage round={item} myName={myName} opponentName={opponentName} />,
      })),
    [rounds, myName, opponentName],
  )

  const count = rounds.length
  if (count === 0)
    return (
      <div className="flex h-full flex-col">
        <h2 className="jo-type-headline m-0 flex-none px-4">{t('result.details')}</h2>
        <div className="min-h-0 flex-1">
          <EmptyState icon={ListChecksIcon} title={t('result.reviewEmpty')} description={t('result.reviewEmptyText')} />
        </div>
      </div>
    )
  const round = rounds[index]
  const done = reported.includes(index)
  const tabs = rounds.map((item) => ({ me: answerOf(item.myAnswer), opponent: answerOf(item.opponentAnswer), points: item.myAnswer?.points ?? 0 }))

  return (
    <div className="flex h-full flex-col gap-3 pb-2">
      <div className="grid flex-none gap-3 px-4">
        <h2 className="jo-type-headline m-0">{t('result.details')}</h2>
        <RoundReviewTabs rounds={tabs} value={index} onChange={setIndex} compact={compact} />
      </div>
      <TabsScrollView contained className="min-h-0 flex-1" value={String(index)} onChange={(value) => setIndex(Number(value))} pages={pages} />
      <div className="grid flex-none gap-1 px-4">
        {/* Ni points ni flèches (2026-11-14) : les onglets de manche pilotent le carousel, on peut aussi balayer. */}
        <Button variant="plain" tone="neutral" size="M" full icon={done ? CheckIcon : FlagIcon} disabled={done} onClick={() => round && onReport(round, index, count)}>
          {done ? t('result.questionReported') : t('result.reportQuestion')}
        </Button>
      </div>
    </div>
  )
}
