import { isBonusRound, ROUNDS, useResultScreen, type ResultScreen, type ReviewRound } from '@joutio/client/game'
import { errorText } from '@/shared/error'
import { FlagIcon, GiftIcon, LightningIcon, WarningCircleIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom'
import { useBlockPlayer, useConfirmBlock } from '@/features/block'
import { usePlayerIdentity } from '@/features/me'
import { useBotDifficulty, useStartMatchmaking, useStartTraining } from '@/features/play'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { botTier, tierOf } from '@/shared/tier'
import { useCompactHeight } from '@/shared/use-compact-height'
import {
  Button,
  EloSummary,
  EmptyState,
  IconButton,
  Logo,
  MasteryRing,
  Notice,
  ResultHeader,
  ResultPages,
  Screen,
  SwipeHint,
  tokens,
  useRegular,
  type MatchOutcome,
  type RoundResult,
  type TierCode,
} from '@/ui'
import { useRematchRequest } from '../hooks/use-result'
import { celebrated } from '../lib/celebrated'
import { DuelReview } from './duel-review'
import { ResultProgress } from './result-progress'
import { unlocksOf } from '../lib/unlocks'
import type { ResultReportContext } from './report-pages'

/** Hauteur des pages sous laquelle le résultat passe en compact (`resultat.md` § 4 bis) : l'iPhone Duo plié y passe. */
const COMPACT_RESULT_HEIGHT = 690

const ORDER = Object.keys(tokens.tier) as TierCode[]

/** Pastilles des manches d'un joueur, d'après la revue (manches closes). */
function streakOf(rounds: readonly ReviewRound[], side: 'myAnswer' | 'opponentAnswer'): RoundResult[] {
  return Array.from({ length: ROUNDS }, (_, index) => {
    const round = rounds.find((item) => item.round === index + 1)
    if (!round) return 'unplayed'
    const correct = round[side]?.correct === true
    if (isBonusRound(index)) return correct ? 'bonusCorrect' : 'bonusWrong'
    return correct ? 'correct' : 'wrong'
  })
}

function Loading() {
  return (
    <div className="grid h-full place-items-center bg-jo-bg">
      <Logo size={32} className="animate-pulse" />
    </div>
  )
}

/**
 * Résultat d'un duel (`resultat.md`, lab `resultat.tsx`). Juste après le duel (`celebrate`, une seule fois par partie) :
 * la page des récompenses s'ouvre sur le résultat ; ensuite (historique, rechargement, retour), le résultat seul, d'où le
 * bouton « Récompenses » la rouvre. Bilan et manches sont relus en
 * REST (la partie est terminée) ; la récompense est poussée par le serveur dès qu'elle est calculée.
 */
export function ResultPage() {
  const { gameId = '' } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const t = useT()
  const passed = location.state as { celebrate?: boolean } | null
  // Lu une seule fois : la séquence ne se rejoue ni au rechargement, ni au retour arrière, ni depuis l'historique.
  const [celebrate] = useState(() => passed?.celebrate === true && !celebrated.has(gameId))
  useEffect(() => {
    if (passed?.celebrate !== true) return
    celebrated.add(gameId)
    void navigate(`${location.pathname}${location.search}`, { replace: true, state: { ...passed, celebrate: false } })
  }, [gameId, location.pathname, location.search, navigate, passed])
  // L'écran vient du BFF, relu à chaque part comptée de la récompense.
  const result = useResultScreen(gameId)

  // Une partie pas encore close côté lecture (`IN_PROGRESS`) se relit sur le signal de la partie.
  if (result.data && result.data.outcome !== 'IN_PROGRESS') return <ResultContent gameId={gameId} data={result.data} celebrate={celebrate} />
  if (result.isError) {
    return (
      <div className="grid h-full place-items-center bg-jo-bg px-4">
        <EmptyState
          icon={WarningCircleIcon}
          title={t('result.loadError')}
          description={errorText(result.error)}
          action={
            <Button loading={result.isRefetching} onClick={() => void result.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      </div>
    )
  }
  return <Loading />
}

type ContentProps = { gameId: string; data: ResultScreen; celebrate: boolean }

function ResultContent({ gameId, data, celebrate }: ContentProps) {
  const t = useT()
  const navigate = useNavigate()
  const identity = usePlayerIdentity()
  const { topic, me, opponent } = data
  const myId = me.player.playerId
  const opponentId = opponent?.player.playerId ?? null
  const myName = me.player.pseudonym
  const bot = data.botDifficulty !== null
  const cancelled = data.outcome === 'CANCELLED'
  const opponentName = bot ? t('duel.bot') : (opponent?.player.pseudonym ?? t('topic.opponent'))
  const outcome: MatchOutcome = data.forfeiterId === myId ? 'forfeit' : data.outcome === 'WIN' ? 'win' : data.outcome === 'LOSS' ? 'loss' : 'draw'
  const myAvatar = usePlayerAvatar(me.player)
  const opponentAvatar = usePlayerAvatar(opponent?.player)
  const training = useStartTraining({ replace: true })
  const matchmaking = useStartMatchmaking({ replace: true })
  const difficulty = useBotDifficulty((state) => state.difficulty)
  const rematch = useRematchRequest({ opponentId, topicId: topic.topicId, gameId })
  const block = useBlockPlayer({ playerId: opponentId ?? '', pseudonym: opponentName })
  const confirmBlock = useConfirmBlock()
  // Pages verticales du résultat : 0 le résultat, 1 Détails du duel (`resultat.md` § 6, comme le mobile).
  const [page, setPage] = useState<0 | 1>(0)
  // Zone des pages trop courte (iPhone Duo plié) : résultat compact (`resultat.md` § 4 bis).
  const [pagesRef, compact] = useCompactHeight(COMPACT_RESULT_HEIGHT)
  const regular = useRegular()
  const [reportedRounds, setReportedRounds] = useState<readonly number[]>([])

  // Elo du bilan de la partie, à défaut l'Elo courant (le serveur choisit) ; le cadre de rang s'en déduit.
  const rating = data.elo?.rating ?? me.rating ?? 0
  const myTier = data.elo || me.rating !== null ? tierOf(rating) : undefined
  const opponentRating = data.elo?.opponentRated ? data.elo.opponentRating : null
  const ratedTier = opponentRating === null ? undefined : tierOf(opponentRating)
  // Le robot n'a pas d'Elo : son cadre suit sa difficulté.
  const opponentTier = data.botDifficulty ? botTier(data.botDifficulty) : ratedTier
  // Récompenses de la partie : leur page s'ouvre d'elle-même à la fin du duel, puis par le bouton de la barre.
  const rewards = unlocksOf(data).length
  const location = useLocation()
  const opened = useRef(false)
  const openRewards = () => void navigate(ROUTES.resultRewards(gameId))
  // Après le nettoyage de l'état `celebrate` par la page, sans quoi son remplacement effacerait l'entrée poussée.
  const cleared = (location.state as { celebrate?: boolean } | null)?.celebrate !== true
  useEffect(() => {
    if (!celebrate || !cleared || opened.current || rewards === 0) return
    opened.current = true
    void navigate(ROUTES.resultRewards(gameId))
  }, [celebrate, cleared, rewards, gameId, navigate])
  const mastery = data.mastery

  const quit = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.topic(topic.topicId), { replace: true }))

  // ─── Résultat ───
  const rankTier = tierOf(rating)
  const nextTier = ORDER[ORDER.indexOf(rankTier) + 1]
  const nextRank = nextTier ? { rank: tokens.tier[nextTier].label, at: tokens.tier[nextTier].minElo } : undefined
  // Une partie annulée n'a rien à revoir : Détails du duel le dit.
  const reviewRounds = cancelled ? [] : data.rounds
  // Un compte supprimé n'a plus de carte : ni fiche, ni signalement, ni revanche.
  const canReport = !bot && !cancelled && opponentId !== null

  // Résultat (en-tête, Elo, maîtrise, actions) : page 1 du pager, ou volet gauche en largeur « regular ».
  const summary = (
    // Trois zones à place fixe (`resultat.md` § 4) : en-tête en haut, actions en bas, progression dans le reste.
    <div className="flex min-h-0 flex-1 flex-col gap-5 px-4 pb-2">
      <ResultHeader
        outcome={cancelled ? 'draw' : outcome}
        topic={topic.name}
        category={topic.category}
        me={{
          name: myName,
          src: myAvatar,
          tier: myTier,
          score: data.myScore,
          streak: streakOf(data.rounds, 'myAnswer'),
          premium: me.player.premium,
          onOpen: () => identity.open(myId),
        }}
        opponent={{
          name: opponentName,
          src: opponentAvatar,
          tier: opponentTier,
          score: data.opponentScore,
          streak: streakOf(data.rounds, 'opponentAnswer'),
          premium: opponent?.player.premium ?? false,
          // Le robot et un compte supprimé n'ont pas de fiche.
          onOpen: opponentId ? () => identity.open(opponentId) : undefined,
        }}
      />
      <ResultProgress
        compact={compact}
        notice={
          bot || cancelled ? (
            <Notice tone="training" title={t(cancelled ? 'result.cancelled' : 'result.training')} message={t(cancelled ? 'result.cancelledText' : 'result.trainingText')} />
          ) : undefined
        }
        rank={
          <EloSummary
            compact={compact}
            elo={rating}
            delta={data.elo?.rated ? data.elo.ratingChange : 0}
            rank={tokens.tier[rankTier].label}
            floor={tokens.tier[rankTier].minElo}
            next={nextRank}
          />
        }
        mastery={(size) => (
          <MasteryRing
            tier={mastery ? tokens.tier[mastery.tier].label : '—'}
            next={mastery?.nextTier ? tokens.tier[mastery.nextTier].label : undefined}
            gained={mastery?.xpGained ?? 0}
            remaining={mastery?.remainingXp ?? 0}
            size={size}
            state={data.reward === null ? 'pending' : 'done'}
          />
        )}
      />
      <div className="grid grid-cols-2 gap-2">
        {bot ? (
          <Button full icon={LightningIcon} loading={training.isPending} disabled={matchmaking.isPending} onClick={() => training.start(topic.topicId, difficulty)}>
            {t('result.replay')}
          </Button>
        ) : (
          <Button full icon={LightningIcon} loading={rematch.sending} disabled={rematch.state !== 'idle' || !opponentId} onClick={rematch.send}>
            {rematch.state === 'pending' && rematch.countdown
              ? t('result.rematchWaiting', { countdown: rematch.countdown })
              : rematch.state === 'refused'
                ? t('result.rematchRefused')
                : t('result.rematch')}
          </Button>
        )}
        <Button variant="gray" tone="neutral" full loading={matchmaking.isPending} disabled={training.isPending || rematch.sending} onClick={() => matchmaking.start(topic.topicId)}>
          {t('result.newOpponent')}
        </Button>
      </div>
    </div>
  )
  const review = (
    <DuelReview
      compact={compact}
      rounds={reviewRounds}
      myName={myName}
      opponentName={opponentName}
      reported={reportedRounds}
      onReport={(_round, index) => void navigate(ROUTES.reportResultQuestion(gameId, index))}
    />
  )

  return (
    <Screen
      overlay={
        <Outlet
          context={
            {
              topicName: topic.name,
              rounds: data.rounds,
              opponent: canReport && opponentId ? { playerId: opponentId, name: opponentName } : null,
              onQuestionSent: (index) => setReportedRounds((reported) => [...reported, index]),
              onBlock: () => confirmBlock(opponentName, () => block.block(true)),
            } satisfies ResultReportContext
          }
        />
      }
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[var(--jo-size-top-bar)] flex-none items-center justify-between px-2">
          <div className="flex gap-1">
            {canReport && <IconButton icon={FlagIcon} label={t('result.reportPlayer', { name: opponentName })} variant="plain" tone="neutral" onClick={() => void navigate(ROUTES.reportResultPlayer(gameId))} />}
            {rewards > 0 && <IconButton icon={GiftIcon} label={t('result.rewards')} variant="plain" tone="neutral" onClick={openRewards} />}
          </div>
          <IconButton icon={XIcon} label={t('result.quit')} variant="plain" tone="neutral" onClick={quit} />
        </div>
        <div ref={pagesRef} className="min-h-0 flex-1">
        {regular ? (
          // Largeur « regular » (cadre paysage, tablette en paysage, 2026-11-16, `resultat.md` § 4 ter) : deux volets,
          // le résultat à gauche, les Détails du duel ouverts à droite ; ni pager ni bandeau à glisser.
          <div className="grid h-full grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="flex h-full min-h-0 flex-col overflow-hidden">{summary}</div>
            <div className="min-h-0 border-l border-jo-border pt-1">{review}</div>
          </div>
        ) : (
        <ResultPages page={page} onPageChange={setPage}>
        {/* Page 1 : jamais de défilement ni de débordement, le geste vertical ouvre les détails. */}
        <div className="flex h-full flex-col overflow-hidden">
        {summary}
        {/* Bandeau : annonce la page Détails du duel ; un tap y descend, comme le glissé vers le haut. */}
        <SwipeHint
          direction="up"
          title={t('result.details')}
          hint={t('result.swipeUp')}
          label={t('result.openDetails')}
          onClick={() => setPage(1)}
          className="flex-none pt-3 pb-2"
        />
        </div>
        {review}
        </ResultPages>
        )}
        </div>
      </div>
    </Screen>
  )
}
