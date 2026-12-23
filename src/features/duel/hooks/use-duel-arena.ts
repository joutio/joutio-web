import {
  answerDeadlineMs,
  Arena,
  firstAnswerPct,
  isQuestionChoice,
  LATE_JOIN_MS,
  PENDING_ECHO_GRACE_MS,
  ROUND_SECONDS,
  useAnswerRound,
  type ArenaScene,
  type DuelState,
  type QuestionChoice,
} from '@joutio/client/game'
import { useEffect, useMemo, useRef, useState } from 'react'

/* Repris de joutio-mobile (features/duel/hooks/use-duel-arena.ts) : garder aligné. */

type GaugeState = 'idle' | 'correct' | 'wrong'

/** Option de réponse affichée (`A`→`D`, libellé dans la langue du joueur). */
export interface AnswerOption {
  choice: string
  label: string
}

function toAnswerList(record: Partial<Record<QuestionChoice, string>> | undefined): AnswerOption[] {
  if (!record) return []
  return (Object.keys(record) as QuestionChoice[]).sort().map((choice) => ({ choice, label: record[choice] ?? '' }))
}

export interface UseDuelArenaParams {
  gameId: string
  /** État du duel vu par le joueur (écran, puis canal de la partie). */
  game: DuelState
  /** Horloge serveur corrigée (ms epoch), rafraîchie par le tick de l'arène. */
  now: number
  serverNow: () => number
  /** Relit l'écran de l'arène (rattrapage, réconciliation d'une réponse optimiste). */
  refresh: () => void
}

/**
 * View model de l'arène : dérive de l'état du duel (masqué selon le joueur) et de la scène serveur tout ce que l'écran affiche
 * (round courant, réponses, jauges, saisie) et porte la **sélection optimiste** de réponse.
 *
 * <p>La saisie suit la phase serveur (`ANSWERABLE`) : l'horloge cliente n'a pas le pouvoir de
 * verrouiller le joueur.</p>
 */
export function useDuelArena({ gameId, game, now, serverNow, refresh }: UseDuelArenaParams) {
  // Renvoi de la réponse par la lib (idempotent par manche, tentatives de 2,5 s, jamais sur une 4xx).
  const answer = useAnswerRound()
  // Sélection locale optimiste : affichée dès le clic, remplacée par l'écho serveur
  // (`PLAYER_ANSWERED`). `sentAt` sert au rattrapage REST si l'écho tarde.
  const [pending, setPending] = useState<{
    round: number
    choice: QuestionChoice
    sentAt: number
  } | null>(null)

  const scene: ArenaScene = useMemo(() => new Arena(game).sceneAt(now), [game, now])

  const roundIndex = scene.kind === 'question' || scene.kind === 'reveal' ? scene.round : scene.kind === 'roundIntro' ? scene.round : 0
  const currentRound = scene.kind === 'question' || scene.kind === 'reveal' ? scene.roundState : null

  const { myScore, opponentScore: theirScore } = game

  const question = currentRound?.question ?? null
  const answers = useMemo(() => toAnswerList(question?.answers), [question])
  const questionText = question?.text ?? ''
  const imageUrl = question?.imageUrl ?? null
  const imageAlt = question?.imageAlt ?? null
  // Client arrivé après le début de la question (reprise/rechargement) : on saute le délai de
  // lecture et les animations d'entrée pour rendre la question immédiatement. **Décidé une fois par manche, au premier
  // regard** (intro ou question) : recalculé à chaque rendu, `elapsedMs` dépassait `LATE_JOIN_MS` en pleine question
  // et coupait l'apparition des réponses (révélées à `QUESTION_READ_MS`) dès que l'intro n'avait pas signalé sa fin.
  // État ajusté pendant le rendu (motif React « état dérivé ») : la valeur est figée au premier rendu de la manche.
  const [lateRounds, setLateRounds] = useState<Record<number, boolean>>({})
  const firstLook = scene.kind === 'roundIntro' || scene.kind === 'question' ? scene.kind === 'question' && scene.elapsedMs > LATE_JOIN_MS : null
  if (firstLook !== null && 'round' in scene && !(scene.round in lateRounds)) {
    setLateRounds((previous) => ({ ...previous, [scene.round]: firstLook }))
  }
  const joinedLate = lateRounds[roundIndex] ?? firstLook ?? false
  const correctAnswer = currentRound?.correctAnswer ?? null

  // Chaque réponse comptée (justesse, points) arrive dès qu'elle est donnée ; le choix de l'adversaire, à la clôture.
  const yourAnswer = currentRound?.myAnswer ?? null
  const opponentAnswer = currentRound?.opponentAnswer ?? null
  const yourPick = yourAnswer?.choice ?? null
  const theirPick = opponentAnswer?.choice ?? null
  const yourCorrect = yourAnswer?.correct ?? null
  const theirCorrect = opponentAnswer?.correct ?? null
  const gain = yourAnswer || opponentAnswer ? { you: yourAnswer?.points ?? 0, them: opponentAnswer?.points ?? 0 } : null
  const firstAnswerPctValue = useMemo(() => firstAnswerPct(currentRound), [currentRound])

  // Sélection optimiste du round courant, tant que le serveur n'a rien enregistré.
  const pendingAnswer = pending && pending.round === roundIndex && scene.kind === 'question' && !yourPick ? pending : null
  const pendingChoice = pendingAnswer?.choice ?? null

  // L'écho de ma réponse tarde : l'arène demande un rattrapage (`resync`) au lieu d'attendre la reconnexion.
  const pendingEchoOverdue = pendingAnswer != null && now - pendingAnswer.sentAt > PENDING_ECHO_GRACE_MS

  const isAnswerable = scene.kind === 'question' && !scene.locked && !scene.overdue && !yourPick && pendingAnswer == null

  // Affichage réel des réponses de chaque manche (montre locale, une durée seulement) : le temps de réflexion envoyé
  // part de là, pas de l'horodatage serveur que la latence décale. La lecture verrouillée n'en fait pas partie.
  const answersShownAt = useRef<Record<number, number>>({})
  const showing = scene.kind === 'question' && !scene.locked
  useEffect(() => {
    if (showing && !(roundIndex in answersShownAt.current)) answersShownAt.current[roundIndex] = Date.now()
  }, [showing, roundIndex])

  const timeLeftDisplay = scene.kind === 'question' || scene.kind === 'reveal' ? scene.timeLeft : ROUND_SECONDS

  const gauge: { you: GaugeState; them: GaugeState } = {
    you:
      scene.kind === 'reveal' && correctAnswer != null
        ? yourPick === correctAnswer
          ? 'correct'
          : 'wrong'
        : yourCorrect === true
          ? 'correct'
          : yourCorrect === false
            ? 'wrong'
            : 'idle',
    them:
      scene.kind === 'reveal' && correctAnswer != null
        ? theirPick === correctAnswer
          ? 'correct'
          : 'wrong'
        : theirCorrect === true
          ? 'correct'
          : theirCorrect === false
            ? 'wrong'
            : 'idle',
  }

  const handleAnswer = (choice: string) => {
    if (!isAnswerable || !isQuestionChoice(choice)) return
    const round = roundIndex
    const clientElapsedMs = Math.max(0, Date.now() - (answersShownAt.current[round] ?? Date.now()))
    setPending({ round, choice, sentAt: serverNow() })
    answer.mutate(
      { path: { gameId, round: round + 1 }, body: { choice, clientElapsedMs } },
      {
        // Refus ou tentatives épuisées : la sélection est levée (le joueur peut retenter tant que la manche est
        // ouverte) et la partie relue dit si la réponse a tout de même été enregistrée.
        onError: () => {
          setPending((current) => (current?.round === round ? null : current))
          refresh()
        },
      },
    )
  }

  return {
    scene,
    roundIndex,
    myScore,
    theirScore,
    answers,
    questionText,
    imageUrl,
    imageAlt,
    joinedLate,
    correctAnswer,
    yourPick,
    theirPick,
    yourCorrect,
    theirCorrect,
    /**
     * Fin du chrono de réponse du round (instant serveur, ms epoch) : le tic-tac de l'arène s'y
     * cale comme sur les countdowns (`useCountdownTicks`). `null` hors question/reveal.
     */
    answerDeadlineAt: answerDeadlineMs(currentRound),
    gain,
    firstAnswerPctValue,
    pendingChoice,
    pendingEchoOverdue,
    isAnswerable,
    timeLeftDisplay,
    gauge,
    handleAnswer,
  }
}

export type DuelArena = ReturnType<typeof useDuelArena>
