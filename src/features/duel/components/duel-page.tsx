import { toastError } from '@/shared/error'
import { Arena, forfeitSecondsOf, isBonusRound, LATE_JOIN_MS, MAX_SCORE, ROUND_INTRO_MS, ROUNDS, duelAbortOf, useDuelReady, useDuelScreen, useForfeitGame, VS_DURATION_MS, type DuelScreen, type DuelState } from '@joutio/client/game'
import { FlagIcon, WifiSlashIcon } from '@phosphor-icons/react'
import { memo, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { useBlocker, useNavigate, useParams, type BlockerFunction } from 'react-router-dom'
import { useBusyScreen } from '@/lib/busy'
import { useT } from '@/lib/i18n'
import { readServerNow, useServerClock, useServerNow } from '@/lib/realtime'
import { useDeviceSettings } from '@/shared/device-settings'
import { ROUTES } from '@/shared/routes'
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
import { loadImage, usePrefetchQuestionImages } from '../hooks/use-game'
import { useDuelFaces } from '../hooks/use-versus-players'
import { useVersusTransition } from '../lib/versus-transition'
import { DuelCancelled } from './duel-cancelled'

/** État vide de l'arène tant que l'écran se charge : les hooks de l'arène tournent avant tout retour anticipé. */
const EMPTY_DUEL: DuelState = {
  gameId: '',
  status: 'IN_PROGRESS',
  ready: false,
  startedAt: null,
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

/** Entre le départ donné au face-à-face tenu et l'ouverture de ses volets (de la moitié à 74 % de sa séquence). */
const VERSUS_LEAD_MS = VS_DURATION_MS * 0.24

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

/** `frozen` : le contenu reste tel qu'il a été rendu en dernier, le temps que l'annonce de manche le couvre. */
const Held = memo(
  function Held({ children }: { frozen: boolean; children: ReactNode }) {
    return children
  },
  (_, next) => next.frozen,
)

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
export function DuelPage() {
  useBusyScreen()
  const { gameId = '' } = useParams()
  const navigate = useNavigate()
  const t = useT()
  // Réglages › Icônes et points des réponses (local à l'appareil, désactivé par défaut).
  const answerDetails = useDeviceSettings((state) => state.answerDetails)
  useToastSuppression()
  useServerClock()
  const screen = useDuelScreen(gameId)
  const connectionBanner = useGlobalBanner()
  const now = useServerNow(100)
  const duel: DuelScreen | null = screen.data ?? null
  const game = duel?.state ?? null
  usePrefetchQuestionImages(duel?.questionImageUrls ?? [])
  const { mySeat, opponentSeat, topic, category, official, myName, opponentName, versus: faces } = useDuelFaces(duel)
  // Arrivé par le salon : le face-à-face est joué par la transition, au-dessus des pages.
  const introduced = useVersusTransition((state) => state.played === gameId)

  const arena = useDuelArena({ gameId, game: game ?? EMPTY_DUEL, now, serverNow: readServerNow, refresh: () => void screen.refetch() })
  const scene = arena.scene
  const unready = game?.status === 'CANCELED' && game.cancelReason === 'PLAYERS_NOT_READY'
  const expired = unready || (game?.status === 'CANCELED' && game.cancelReason === 'GAME_EXPIRED')
  // Une partie expirée ou jamais lancée n'a pas de bilan : elle garde son écran dédié.
  const finished = scene.kind === 'result' && !expired

  // Partie relue sans transition (rechargement) : c'est le face-à-face de l'arène qui dit quand le joueur est prêt.
  const [versusInPlace, setVersusInPlace] = useState(false)
  const ready = useDuelReady(screen.data, { inPlace: versusInPlace && !introduced, loadImage })

  // Départ : le face-à-face joue sa fin assez tôt pour que ses volets s'ouvrent à l'instant de l'annonce (`introAt`).
  const firstIntroAt = game ? new Arena(game).sortedRounds()[0]?.introAt : null
  const released = scene.kind === 'vs' && firstIntroAt != null && now >= Date.parse(firstIntroAt) - VERSUS_LEAD_MS
  const release = useVersusTransition((state) => state.release)
  useEffect(() => {
    if (released) release(gameId)
  }, [released, gameId, release])
  // Le face-à-face a été à l'écran : l'annonce de la manche 1 est découverte par ses volets, sans entrée.
  const [sawVersus, setSawVersus] = useState(false)
  if (scene.kind === 'vs' && !sawVersus) setSawVersus(true)
  const [versusGone, setVersusGone] = useState(false)

  // Page ouverte après la fenêtre du face-à-face : la transition se retire sans jouer sa fin.
  const handOver = useVersusTransition((state) => state.handOver)
  const pastVersus = scene.kind !== 'waiting' && scene.kind !== 'vs'
  useEffect(() => {
    if (pastVersus) handOver(gameId)
  }, [pastVersus, gameId, handOver])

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
  // Manche dont l'annonce couvre l'écran : jusque-là, la révélation précédente reste dessous.
  const [introCovered, setIntroCovered] = useState<number | null>(null)
  // Intro de manche réellement montée : seule celle-ci peut déborder sur le début de la question.
  const [introSeen, setIntroSeen] = useState<number | null>(null)
  if (scene.kind === 'roundIntro' && introSeen !== scene.round) setIntroSeen(scene.round)

  // Adversaire sans connexion : compte à rebours jusqu'à son forfait, à l'horloge serveur, annoncé une seule fois.
  const forfeitIn = finished ? null : forfeitSecondsOf(game?.opponentForfeitAt, now)
  const forfeitBanner = useBannerPresence(
    forfeitIn === null ? null : (
      <Banner silent tone="warning" icon={WifiSlashIcon} title={t('duel.disconnected', { name: opponentName })} message={t('duel.forfeitIn', { seconds: forfeitIn })} />
    ),
  )

  if (expired && duel) {
    const reason = unready ? duelAbortOf(undefined, duel.state) : duel.state.startedAt === null ? 'ABSENT' : 'EXPIRED'
    return <DuelCancelled reason={reason} topic={duel.topic} />
  }

  if (!duel || !game || finished) {
    return (
      <Stage>
        <div className="grid flex-1 place-items-center">
          <Logo size={32} className="animate-pulse" />
        </div>
      </Stage>
    )
  }

  // L'arène reste montée sous l'intro de manche : l'intro la recouvre puis se retire.
  const inRound = scene.kind === 'question' || scene.kind === 'reveal' || scene.kind === 'roundIntro'
  const revealed = scene.kind === 'reveal'
  // L'intro reste posée jusqu'à la fin de son animation : la scène de question qui la suit peut arriver une image plus tôt
  // (rendu, horloge), ce qui coupait le retrait du bandeau. Au-delà de la marge, la scène serveur l'emporte.
  // La manche 1 est posée sous le face-à-face dès qu'il joue sa fin.
  const introRound = released ? 0 : scene.kind === 'roundIntro' ? scene.round : scene.kind === 'question' && scene.round === introSeen && scene.elapsedMs < INTRO_TAIL_MS ? scene.round : null
  const introOpen = introRound !== null && introDone !== introRound
  const opened = introRound === 0 && (introduced || sawVersus)
  // Découverte par les volets, elle attend l'instant serveur pour jouer.
  const introPlaying = !(opened && scene.kind === 'vs')
  // Partie relue sans transition : l'arène joue le face-à-face, jusqu'à la fin de son ouverture.
  const versus = !introduced && sawVersus && !versusGone
  const introElapsed = scene.kind === 'roundIntro' && scene.elapsedMs > LATE_JOIN_MS ? scene.elapsedMs : 0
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
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden">
      {inRound && (
        <Held frozen={introOpen && introCovered !== introRound}>
        <div className="flex min-h-0 flex-1 flex-col">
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
                // Vide sous l'annonce : sa sortie découvre la place de la question, qui entre ensuite.
                text={introOpen ? '' : arena.questionText}
                image={introOpen ? undefined : (arena.imageUrl ?? undefined)}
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
        </Held>
      )}
      {introOpen && introRound !== null && (
        <div className="absolute inset-0">
          <RoundIntro
            key={`intro-${introRound}-${introPlaying}`}
            round={introRound + 1}
            total={ROUNDS}
            topic={topic}
            category={category}
            official={official}
            results={roundResults(game, arena.roundIndex)}
            bonus={isBonusRound(introRound)}
            animated={introPlaying}
            opened={opened}
            duration={ROUND_INTRO_MS}
            // Arrivé en cours d'intro : la séquence reprend à l'instant serveur (`sceneAt`), comme le mobile.
            elapsedMs={introElapsed}
            onCovered={() => setIntroCovered(introRound)}
            onComplete={() => setIntroDone(introRound)}
          />
        </div>
      )}
      {versus && (
        <div className="absolute inset-0 z-20">
          <VersusIntro
            {...faces}
            animated
            stays={scene.kind === 'vs' && !released}
            progress={game.rounds.some((round) => round.introAt != null) ? 1 : ready ? 0.75 : 0.5}
            duration={VS_DURATION_MS}
            // Arrivé après sa fermeture : la scène est déjà en place.
            elapsedMs={scene.kind === 'vs' ? Math.min(scene.elapsedMs, VS_DURATION_MS / 2) : VS_DURATION_MS / 2}
            onHeld={() => setVersusInPlace(true)}
            onComplete={() => setVersusGone(true)}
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
