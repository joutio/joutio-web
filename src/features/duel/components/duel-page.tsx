import { Arena, isBonusRound, LATE_JOIN_MS, MAX_SCORE, ROUND_INTRO_MS, ROUNDS, SWOOSH_DURATION_MS, useAbandonGame, useGameStream, VS_DURATION_MS, type GameState } from '@joutio/client/game'
import { countryFlag, countryName } from '@joutio/client/core/geo'
import { FlagIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useLocation, useNavigate, useParams, type BlockerFunction } from 'react-router-dom'
import { useMe } from '@joutio/client/me'
import { usePlayerProfile } from '@joutio/client/profile'
import { useTopic } from '@joutio/client/topics'
import { usePlayerIdentity } from '@/features/me'
import { type PlayTopic } from '@/features/play'
import { useLanguageStore, useT } from '@/lib/i18n'
import { readServerNow, useServerClock, useServerNow } from '@/lib/realtime'
import { useUserAvatar } from '@/shared/avatar'
import { useDeviceSettings } from '@/shared/device-settings'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { toast, useToastSuppression } from '@/shared/toast'
import { toCategoryCode, topicName } from '@/shared/topics'
import {
  Dialog,
  DuelHeader,
  Logo,
  QuestionBlock,
  RoundIntro,
  ScoreGauge,
  TimerBar,
  useGlobalBanner,
  VersusIntro,
  type AnswerCardProps,
  type RoundResult,
} from '@/ui'
import { useDuelArena } from '../hooks/use-duel-arena'
import { useEquippedTitle } from '../hooks/use-equipped-title'
import { usePrefetchQuestionImages } from '../hooks/use-game'
import { versusElapsedMs } from '../lib/versus'
import { DuelCancelled } from './duel-cancelled'
import { selectUserId, useSessionStore } from '@/lib/session'

/** Marge pendant laquelle l'intro de manche finit son animation après le début de la question (ms). */
const INTRO_TAIL_MS = 400

/** Pastilles des manches, d'après les réponses du joueur. */
function roundResults(game: GameState, userId: string, current: number): RoundResult[] {
  const rounds = new Arena(game).sortedRounds()
  return Array.from({ length: ROUNDS }, (_, index) => {
    const bonus = isBonusRound(index)
    const round = rounds[index]
    if (round?.phase === 'CLOSED') {
      const correct = round.playerAnswers[userId]?.correct === true
      return bonus ? (correct ? 'bonusCorrect' : 'bonusWrong') : correct ? 'correct' : 'wrong'
    }
    if (index === current) return bonus ? 'bonus' : 'current'
    return bonus ? 'bonus' : 'upcoming'
  })
}

/** Écran toujours sombre, quel que soit le thème (`duel.md` § 1). */
function Dark({ children }: { children: ReactNode }) {
  return (
    <div data-jo-theme="dark" className="relative flex h-full flex-col overflow-hidden bg-jo-bg text-jo-text">
      {children}
    </div>
  )
}

/**
 * Duel (`duel.md`, lab `duel.tsx`) : toujours sombre, sans onglets ni toasts. Le fil est piloté par les seuls instants
 * serveur (`Arena.sceneAt` de `@joutio/client`) : face-à-face → manche → question → révélation → … → résultat.
 * Quitter l'écran (retour, lien) pendant la partie ouvre la confirmation d'abandon.
 */
export function DuelPage() {
  const { gameId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const t = useT()
  // Réglages › Icônes et points des réponses (local à l'appareil, désactivé par défaut).
  const answerDetails = useDeviceSettings((state) => state.answerDetails)
  const language = useLanguageStore((state) => state.language)
  useToastSuppression()
  useServerClock()
  const me = useMe(useSessionStore(selectUserId) ?? undefined).data
  const identity = usePlayerIdentity()
  const userId = me?.userId ?? ''
  const passed = (location.state as { topic?: PlayTopic } | null)?.topic
  const stream = useGameStream(gameId)
  const connectionBanner = useGlobalBanner()
  const now = useServerNow(100)
  const game = stream.state

  // Sujet : passé par le salon, sinon relu (rechargement de la page).
  const live = useTopic(passed?.name ? undefined : (game?.topicId ?? undefined)).data
  const topic = passed?.name ?? (live ? topicName(live.names, language) : '')
  const category = toCategoryCode(passed?.category ?? live?.category)

  const isPlayer1 = game?.player1Id === userId
  const opponentId = game ? (isPlayer1 ? game.player2Id : game.player1Id) : null
  const vsBot = game?.player2Type === 'BOT'
  const opponentProfile = usePlayerProfile(opponentId && !vsBot ? opponentId : undefined, useSessionStore(selectUserId) ?? undefined)
  const myAvatar = useUserAvatar(me)
  const myTitle = useEquippedTitle(me?.equippedTitle, language)
  const opponentTitle = useEquippedTitle(vsBot ? null : opponentProfile.data?.equippedTitle, language)
  const opponentAvatar = useUserAvatar(vsBot ? null : opponentProfile.data)
  usePrefetchQuestionImages(game?.questionImageUrls ?? [])

  const arena = useDuelArena({
    gameId,
    game: game ?? ({ gameId, rounds: {} } as GameState),
    now,
    serverNow: readServerNow,
    userId,
    language,
  })
  const scene = arena.scene
  const expired = game?.status === 'CANCELED' && game.canceledReason === 'GAME_EXPIRED'
  // Une partie expirée n'a pas de bilan : elle garde son écran dédié.
  const finished = scene.kind === 'result' && !expired

  // Rattrapage : une transition serveur attendue tarde, ou l'écho de ma réponse : le flux rejoue l'historique.
  const overdue = 'overdue' in scene && scene.overdue
  const { resync } = stream
  useEffect(() => {
    if (overdue || arena.pendingEchoOverdue) resync()
  }, [overdue, arena.pendingEchoOverdue, resync])

  // Fin : la scène décide (la révélation finale reste affichée `RESULT_DELAY_MS`) ; le bilan remplace l'arène.
  const leaving = useRef(false)
  useEffect(() => {
    if (!finished || leaving.current) return
    leaving.current = true
    void navigate(ROUTES.result(gameId), { replace: true, state: { celebrate: true, topic: passed ?? (game?.topicId ? { topicId: game.topicId, name: topic, category } : undefined) } })
  }, [finished, gameId, navigate, passed, game?.topicId, topic, category])

  // Abandon : toute sortie de l'écran pendant la partie demande confirmation (retour du navigateur compris).
  const playing = Boolean(game && stream.status?.loaded) && !finished && !expired && game?.status === 'IN_PROGRESS'
  const playingRef = useRef(false)
  useEffect(() => {
    playingRef.current = playing
  }, [playing])
  const block = useCallback<BlockerFunction>(({ currentLocation, nextLocation }) => !leaving.current && playingRef.current && currentLocation.pathname !== nextLocation.pathname, [])
  const blocker = useBlocker(block)
  const abandonGame = useAbandonGame(userId)
  const abandon = () =>
    abandonGame.mutate({ gameId }, {
      onSuccess: () => {
          leaving.current = true
          if (blocker.state === 'blocked') blocker.proceed()
          else void navigate(-1)
      },
      onError: () => toast.error(t('duel.abandonError')),
    })
  const [asking, setAsking] = useState(false)
  const confirmOpen = asking || blocker.state === 'blocked'
  const closeConfirm = () => {
    setAsking(false)
    if (blocker.state === 'blocked') blocker.reset()
  }

  const [introDone, setIntroDone] = useState<number | null>(null)
  // Intro de manche réellement montée : seule celle-ci peut déborder sur le début de la question.
  const [introSeen, setIntroSeen] = useState<number | null>(null)
  if (scene.kind === 'roundIntro' && introSeen !== scene.round) setIntroSeen(scene.round)
  const myName = me?.pseudonym ?? ''
  const opponentName = (isPlayer1 ? game?.player2Name : game?.player1Name) ?? (vsBot ? t('duel.bot') : t('topic.opponent'))
  const myTier = me?.progression ? tierOf(me.progression.rating) : undefined
  const opponentProgression = opponentProfile.data?.progression
  const opponentTier = opponentProgression ? tierOf(opponentProgression.rating) : undefined
  const countryLabel = (code?: string | null) => (code ? `${countryFlag(code)} ${countryName(code)}` : undefined)

  if (expired && game) return <DuelCancelled started={game.firstRoundAt !== null} topic={passed ?? (game.topicId ? { topicId: game.topicId, name: topic, category } : undefined)} />

  if (!game || !stream.status?.loaded || finished) {
    return (
      <Dark>
        <div className="grid flex-1 place-items-center">
          <Logo size={32} className="animate-pulse" />
        </div>
      </Dark>
    )
  }

  const roundNumber = arena.roundIndex + 1
  const versus = scene.kind === 'vs' || scene.kind === 'swoosh'
  const versusElapsed = versusElapsedMs(scene)
  // L'arène reste montée sous l'intro de manche : l'intro la recouvre puis se retire.
  const inRound = scene.kind === 'question' || scene.kind === 'reveal' || scene.kind === 'roundIntro'
  const revealed = scene.kind === 'reveal'
  // L'intro reste posée jusqu'à la fin de son animation : la scène de question qui la suit peut arriver une image plus tôt
  // (rendu, horloge), ce qui coupait le retrait du bandeau. Au-delà de la marge, la scène serveur l'emporte.
  const introRound = scene.kind === 'roundIntro' ? scene.round : scene.kind === 'question' && scene.round === introSeen && scene.elapsedMs < INTRO_TAIL_MS ? scene.round : null
  const introOpen = introRound !== null && introDone !== introRound
  // Réponses : à leur place mais invisibles pendant la lecture verrouillée, puis visibles dès la révélation serveur
  // (`revealedAt`) ou au résultat de la manche, jamais derrière l'intro. Elles entrent une à une et se cliquent dès
  // leur entrée ; le chrono part à la fin (`timerRunning`).
  const answersMounted = !introOpen && (scene.kind === 'question' || scene.kind === 'reveal')
  const answersShown = answersMounted && !(scene.kind === 'question' && scene.locked)
  const animateQuestion = !arena.joinedLate || introDone === arena.roundIndex
  const answers: AnswerCardProps[] = arena.answers.map(({ choice, label }) => {
    const mine = arena.yourPick === choice || arena.pendingChoice === choice
    const theirs = revealed && arena.theirPick === choice
    let state: AnswerCardProps['state'] = 'rest'
    if (revealed) state = choice === arena.correctAnswer ? 'correct' : mine || theirs ? 'wrong' : 'unchosen'
    else if (mine) state = arena.yourCorrect === true ? 'correct' : arena.yourCorrect === false ? 'wrong' : 'pending'
    else if (!arena.isAnswerable) state = 'unchosen'
    const notch = mine && theirs ? 'both' : mine ? 'me' : theirs ? 'opp' : 'none'
    return { label, state, notch, onClick: () => arena.handleAnswer(choice) }
  })
  const seconds = Math.max(0, Math.ceil(arena.timeLeftDisplay))
  const timerState = scene.kind === 'question' && scene.timerRunning ? 'running' : 'frozen'
  const gaugeYou = arena.gauge.you === 'idle' ? 'rest' : arena.gauge.you
  const gaugeThem = arena.gauge.them === 'idle' ? 'rest' : arena.gauge.them

  return (
    <Dark>
      {/* Coupure réseau : la bande globale se pose en haut de l'arène (plus de `ReconnectCountdown`). */}
      {connectionBanner && <div className="absolute inset-x-0 top-0 z-10">{connectionBanner}</div>}
      {inRound && (
        <div className="flex h-full flex-col pt-[var(--jo-safe-top,0px)]">
          <TimerBar
            seconds={arena.timeLeftDisplay}
            state={timerState}
            first={arena.firstAnswerPctValue === null ? undefined : (arena.firstAnswerPctValue / 100) * 10}
            deadline={timerState === 'running' && arena.answerDeadlineAt ? { at: arena.answerDeadlineAt, now: readServerNow } : undefined}
            className="flex-none"
          />
          <DuelHeader
            me={{ name: myName, src: myAvatar, score: arena.myScore, tier: myTier, scoreState: gaugeYou, premium: identity.myPremium }}
            opponent={{ name: opponentName, src: opponentAvatar, score: arena.theirScore, scoreState: gaugeThem, premium: !vsBot && identity.premium(opponentProfile.data, opponentId) }}
            seconds={seconds}
            timerState={timerState}
            className="flex-none"
          />
          <div className="relative min-h-0 flex-1">
            <ScoreGauge value={arena.myScore} max={MAX_SCORE} state={gaugeYou} label={t('duel.score', { name: myName })} className="absolute inset-y-0 left-0 h-auto" />
            <ScoreGauge value={arena.theirScore} max={MAX_SCORE} state={gaugeThem} label={t('duel.score', { name: opponentName })} className="absolute inset-y-0 right-0 h-auto" />
            <div className="h-full px-4 pt-2 pb-[calc(var(--jo-safe-bottom,0px)+16px)]">
              <QuestionBlock
                // Remonté à la fin de l'intro : l'énoncé et les réponses se jouent à la première image visible.
                key={`question-${arena.roundIndex}-${introOpen ? 'intro' : 'ready'}`}
                text={arena.questionText}
                meta={t('duel.meta', { topic, round: roundNumber, total: ROUNDS })}
                image={arena.imageUrl ?? undefined}
                imageAlt={arena.imageAlt}
                answers={answersMounted ? answers : undefined}
                answersShown={answersShown}
                details={answerDetails}
                animated={animateQuestion && scene.kind === 'question'}
                // La lecture est la phase verrouillée du serveur : les réponses entrent sans délai à leur arrivée.
                readDelay={false}
              />
            </div>
          </div>
        </div>
      )}
      {introOpen && introRound !== null && (
        <div className="absolute inset-0">
          <RoundIntro
            key={`intro-${introRound}`}
            round={introRound + 1}
            total={ROUNDS}
            topic={topic}
            category={category}
            results={roundResults(game, userId, arena.roundIndex)}
            bonus={isBonusRound(introRound)}
            animated
            duration={ROUND_INTRO_MS}
            // Arrivé en cours d'intro : la séquence reprend à l'instant serveur (`sceneAt`), comme le mobile.
            elapsedMs={scene.kind === 'roundIntro' && scene.elapsedMs > LATE_JOIN_MS ? scene.elapsedMs : 0}
            onComplete={() => setIntroDone(introRound)}
          />
        </div>
      )}
      {versus && (
        <div className="absolute inset-0">
          <VersusIntro
            key="versus"
            me={{ name: myName, src: myAvatar, tier: myTier, title: myTitle, premium: identity.myPremium, rating: me?.progression?.rating, country: countryLabel(me?.country) }}
            opponent={{
              name: opponentName,
              src: opponentAvatar,
              tier: opponentTier,
              title: opponentTitle,
              premium: !vsBot && identity.premium(opponentProfile.data, opponentId),
              rating: opponentProgression?.rating,
              country: countryLabel(opponentProfile.data?.country),
              detail: vsBot ? t('duel.training') : undefined,
            }}
            topic={topic}
            category={category}
            rounds={ROUNDS}
            animated
            duration={VS_DURATION_MS + SWOOSH_DURATION_MS}
            elapsedMs={versusElapsed}
          />
        </div>
      )}
      {scene.kind === 'waiting' && (
        <div className="grid flex-1 place-items-center">
          <Logo size={32} className="animate-pulse" />
        </div>
      )}
      <Dialog
        open={confirmOpen}
        onClose={closeConfirm}
        sheet
        tone="danger"
        icon={FlagIcon}
        title={t('duel.abandonTitle')}
        message={t('duel.abandonText', { name: opponentName })}
        actions={[
          { label: t('duel.abandon'), variant: 'tinted', tone: 'destructive', onClick: abandon },
          { label: t('duel.continue'), variant: 'filled', onClick: closeConfirm },
        ]}
      />
    </Dark>
  )
}
