import { countryFlag, countryName } from '@joutio/client/core/geo'
import { toastError } from '@/shared/error'
import { Arena, forfeitSecondsOf, isBonusRound, LATE_JOIN_MS, MAX_SCORE, ROUND_INTRO_MS, ROUNDS, SWOOSH_DURATION_MS, useDuelScreen, useForfeitGame, VS_DURATION_MS, type DuelPlayerCard, type DuelScreen, type DuelState } from '@joutio/client/game'
import { titleLabel } from '@joutio/client/topics'
import { FlagIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useNavigate, useParams, type BlockerFunction } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { readServerNow, useServerClock, useServerNow } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { useDeviceSettings } from '@/shared/device-settings'
import { ROUTES } from '@/shared/routes'
import { botTier, tierOf } from '@/shared/tier'
import { useToastSuppression } from '@/shared/toast'
import {
  Banner,
  Dialog,
  DuelHeader,
  Logo,
  QuestionBlock,
  RoundIntro,
  ScoreGauge,
  TimerBar,
  useBannerPresence,
  useGlobalBanner,
  VersusIntro,
  type AnswerCardProps,
  type RoundResult,
} from '@/ui'
import { useDuelArena } from '../hooks/use-duel-arena'
import { usePrefetchQuestionImages } from '../hooks/use-game'
import { versusElapsedMs } from '../lib/versus'
import { DuelCancelled } from './duel-cancelled'

/** État vide de l'arène tant que l'écran se charge : les hooks de l'arène tournent avant tout retour anticipé. */
const EMPTY_DUEL: DuelState = {
  gameId: '',
  status: 'IN_PROGRESS',
  startedAt: null,
  firstRoundAt: null,
  endedAt: null,
  winnerId: null,
  forfeiterId: null,
  opponentForfeitAt: null,
  cancelReason: null,
  myScore: 0,
  opponentScore: 0,
  rounds: [],
  version: 0,
}

/** Marge pendant laquelle l'intro de manche finit son animation après le début de la question (ms). */
const INTRO_TAIL_MS = 400

/** Pastilles des manches, d'après les réponses du joueur. */
function roundResults(game: DuelState, current: number): RoundResult[] {
  const rounds = new Arena(game).sortedRounds()
  return Array.from({ length: ROUNDS }, (_, index) => {
    const bonus = isBonusRound(index)
    const round = rounds[index]
    if (round?.status === 'CLOSED') {
      const correct = round.myAnswer?.correct === true
      return bonus ? (correct ? 'bonusCorrect' : 'bonusWrong') : correct ? 'correct' : 'wrong'
    }
    if (index === current) return bonus ? 'bonus' : 'current'
    return bonus ? 'bonus' : 'upcoming'
  })
}

/** Plein écran de l'arène (`duel.md` § 1), au thème de l'utilisateur. */
function Stage({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-jo-bg text-jo-text">
      {children}
    </div>
  )
}

/**
 * Duel (`duel.md`, lab `duel.tsx`) : sans onglets ni toasts. Le fil est piloté par les seuls instants
 * serveur (`Arena.sceneAt` de `@joutio/client`) : face-à-face → manche → question → révélation → … → résultat.
 * Quitter l'écran (retour, lien) pendant la partie ouvre la confirmation d'abandon.
 */
/** Siège d'un joueur de l'arène : avatar, palier de son Elo, Premium. */
function useSeat(card: DuelPlayerCard | null | undefined) {
  const src = usePlayerAvatar(card?.player)
  return { src, premium: card?.player.premium ?? false, tier: card?.rating == null ? undefined : tierOf(card.rating) }
}

export function DuelPage() {
  const { gameId = '' } = useParams()
  const navigate = useNavigate()
  const t = useT()
  // Réglages › Icônes et points des réponses (local à l'appareil, désactivé par défaut).
  const answerDetails = useDeviceSettings((state) => state.answerDetails)
  const language = useLanguageStore((state) => state.language)
  useToastSuppression()
  useServerClock()
  const screen = useDuelScreen(gameId)
  const connectionBanner = useGlobalBanner()
  const now = useServerNow(100)
  const duel: DuelScreen | null = screen.data ?? null
  const game = duel?.state ?? null
  usePrefetchQuestionImages(duel?.questionImageUrls ?? [])
  const mySeat = useSeat(duel?.me)
  const opponentCardSeat = useSeat(duel?.opponent)
  const opponentSeat = duel?.botDifficulty ? { ...opponentCardSeat, tier: botTier(duel.botDifficulty) } : opponentCardSeat

  const arena = useDuelArena({ gameId, game: game ?? EMPTY_DUEL, now, serverNow: readServerNow, refresh: () => void screen.refetch() })
  const scene = arena.scene
  const expired = game?.status === 'CANCELED' && game.cancelReason === 'GAME_EXPIRED'
  // Une partie expirée n'a pas de bilan : elle garde son écran dédié.
  const finished = scene.kind === 'result' && !expired

  // Rattrapage : une transition serveur attendue tarde, ou l'écho de ma réponse : la partie est relue.
  const overdue = 'overdue' in scene && scene.overdue
  const { refetch } = screen
  useEffect(() => {
    if (overdue || arena.pendingEchoOverdue) void refetch()
  }, [overdue, arena.pendingEchoOverdue, refetch])

  // Fin : la scène décide (la révélation finale reste affichée `RESULT_DELAY_MS`) ; le bilan remplace l'arène.
  const leaving = useRef(false)
  useEffect(() => {
    if (!finished || leaving.current) return
    leaving.current = true
    void navigate(ROUTES.result(gameId), { replace: true, state: { celebrate: true } })
  }, [finished, gameId, navigate])

  // Abandon : toute sortie de l'écran pendant la partie demande confirmation (retour du navigateur compris).
  const playing = !finished && !expired && game?.status === 'IN_PROGRESS'
  const playingRef = useRef(false)
  useEffect(() => {
    playingRef.current = playing
  }, [playing])
  const block = useCallback<BlockerFunction>(({ currentLocation, nextLocation }) => !leaving.current && playingRef.current && currentLocation.pathname !== nextLocation.pathname, [])
  const blocker = useBlocker(block)
  const forfeit = useForfeitGame()
  const abandon = () =>
    forfeit.mutateAsync({ path: { gameId } }).then(
      () => {
        leaving.current = true
        if (blocker.state === 'blocked') blocker.proceed()
        else void navigate(-1)
      },
      (error: unknown) => toastError(error, t('duel.abandonError')),
    )
  const [asking, setAsking] = useState(false)
  const confirmOpen = asking || blocker.state === 'blocked'
  const closeConfirm = () => {
    setAsking(false)
    // Après un abandon, la navigation est déjà relancée : rien à retenir.
    if (!leaving.current && blocker.state === 'blocked') blocker.reset()
  }

  const [introDone, setIntroDone] = useState<number | null>(null)
  // Intro de manche réellement montée : seule celle-ci peut déborder sur le début de la question.
  const [introSeen, setIntroSeen] = useState<number | null>(null)
  if (scene.kind === 'roundIntro' && introSeen !== scene.round) setIntroSeen(scene.round)
  const bot = duel?.botDifficulty != null
  const topic = duel?.topic.name ?? ''
  const category = duel?.topic.category ?? 'GENERAL'
  const myName = duel?.me.player.pseudonym ?? ''
  const opponentName = bot ? t('duel.bot') : (duel?.opponent?.player.pseudonym ?? t('topic.opponent'))
  const titleOf = (title: DuelScreen['myTitle'] | undefined) => (title ? { tier: title.tier, text: titleLabel({ tier: title.tier, topicName: title.topic?.name, custom: title.title }, language) } : undefined)
  const countryLabel = (code?: string | null) => (code ? `${countryFlag(code)} ${countryName(code, language)}` : undefined)

  // Adversaire sans connexion : compte à rebours jusqu'à son forfait, à l'horloge serveur, annoncé une seule fois.
  const forfeitIn = finished ? null : forfeitSecondsOf(game?.opponentForfeitAt, now)
  const forfeitBanner = useBannerPresence(
    forfeitIn === null ? null : (
      <Banner silent tone="warning" icon={WifiSlashIcon} title={t('duel.disconnected', { name: opponentName })} message={t('duel.forfeitIn', { seconds: forfeitIn })} />
    ),
  )

  if (expired && duel) return <DuelCancelled started={duel.state.firstRoundAt !== null} topic={duel.topic} />

  if (!duel || !game || finished) {
    return (
      <Stage>
        <div className="grid flex-1 place-items-center">
          <Logo size={32} className="animate-pulse" />
        </div>
      </Stage>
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
  // Réponses : à leur place (montées dès le début, sinon l'énoncé se recentre à leur arrivée) mais invisibles pendant la lecture verrouillée, puis visibles dès la révélation serveur
  // (`revealedAt`) ou au résultat de la manche, jamais derrière l'intro. Elles entrent une à une et se cliquent dès
  // leur entrée ; le chrono part à la fin (`timerRunning`).
  const answersShown = !introOpen && (scene.kind === 'reveal' || (scene.kind === 'question' && !scene.locked))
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
    <Stage>
      {/* Coupure réseau : la bande globale se pose en haut de l'arène (plus de `ReconnectCountdown`). */}
      {connectionBanner && <div className="absolute inset-x-0 top-0 z-10">{connectionBanner}</div>}
      {/* En tête, dans le flux : elle pousse l'arène sans couvrir le chrono ni les réponses, et porte la safe area. */}
      {forfeitBanner && <div className="relative z-30 flex-none">{forfeitBanner}</div>}
      <div aria-hidden className={`h-[var(--jo-safe-top,0px)] flex-none ${forfeitBanner ? 'jo-under-banner' : ''}`} />
      <span role="status" className="sr-only">
        {forfeitIn === null ? '' : t('duel.disconnectedA11y', { name: opponentName })}
      </span>
      <div className="relative flex min-h-0 flex-1 flex-col">
      {inRound && (
        <div className="flex h-full flex-col">
          <TimerBar
            seconds={arena.timeLeftDisplay}
            state={timerState}
            first={arena.firstAnswerPctValue === null ? undefined : (arena.firstAnswerPctValue / 100) * 10}
            deadline={timerState === 'running' && arena.answerDeadlineAt ? { at: arena.answerDeadlineAt, now: readServerNow } : undefined}
            className="flex-none"
          />
          <DuelHeader
            me={{ name: myName, src: mySeat.src, score: arena.myScore, tier: mySeat.tier, scoreState: gaugeYou, premium: mySeat.premium }}
            opponent={{ name: opponentName, src: opponentSeat.src, score: arena.theirScore, tier: opponentSeat.tier, scoreState: gaugeThem, premium: opponentSeat.premium }}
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
                imageAlt={arena.imageAlt ?? undefined}
                answers={answers}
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
            results={roundResults(game, arena.roundIndex)}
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
            me={{ name: myName, ...mySeat, title: titleOf(duel.myTitle), rating: duel.me.rating ?? undefined, country: countryLabel(duel.me.country) }}
            opponent={{
              name: opponentName,
              ...opponentSeat,
              title: titleOf(duel.opponentTitle),
              rating: duel.opponent?.rating ?? undefined,
              country: countryLabel(duel.opponent?.country),
              detail: bot ? t('duel.training') : undefined,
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
      </div>
      <Dialog
        open={confirmOpen}
        onClose={closeConfirm}
        tone="danger"
        icon={FlagIcon}
        title={t('duel.abandonTitle')}
        message={t('duel.abandonText', { name: opponentName })}
        actions={[
          { label: t('duel.abandon'), variant: 'tinted', tone: 'destructive', onClick: abandon },
          { label: t('duel.continue'), variant: 'filled', onClick: closeConfirm },
        ]}
      />
    </Stage>
  )
}
