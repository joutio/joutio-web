import { isBonusRound, ROUNDS, useResultScreen, type ResultScreen, type ReviewRound } from '@joutio/client/game'
import { nextStreakMilestone, type BadgeItem } from '@joutio/client/player'
import { titleLabel, type MasteryTier } from '@joutio/client/topics'
import { FlagIcon, LightningIcon, WarningCircleIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useState, type ReactNode } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { useBlockPlayer, useConfirmBlock } from '@/features/block'
import { usePlayerIdentity } from '@/features/me'
import { useBotDifficulty, useStartMatchmaking, useStartTraining } from '@/features/play'
import { badgeUnlockOf } from '@/features/profile'
import { useShare } from '@/features/share'
import { formatNumber, useWearTitle } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { useCompactHeight } from '@/shared/use-compact-height'
import {
  BadgeUnlock,
  Button,
  cn,
  EloSummary,
  EmptyState,
  IconButton,
  Logo,
  MasteryRing,
  Notice,
  RankPromotion,
  ResultHeader,
  ResultPages,
  Screen,
  StreakUnlock,
  SwipeHint,
  TitleUnlock,
  tokens,
  UnlockSequence,
  useRegular,
  type MatchOutcome,
  type RoundResult,
  type TierCode,
} from '@/ui'
import { useRematchRequest } from '../hooks/use-result'
import { celebrated } from '../lib/celebrated'
import { DuelReview } from './duel-review'
import { ReportPlayerSheet, ReportQuestionSheet } from './report-sheets'

/** Hauteur des pages sous laquelle le résultat passe en compact (`resultat.md` § 4 bis) : l'iPhone Duo plié y passe. */
const COMPACT_RESULT_HEIGHT = 640

const ORDER = Object.keys(tokens.tier) as TierCode[]

type Unlock =
  | { kind: 'streak'; days: number }
  | { kind: 'rank'; from: TierCode; tier: TierCode }
  | { kind: 'title'; tier: MasteryTier; title: string | null }
  | { kind: 'badge'; badge: BadgeItem }

/**
 * Déblocages de la partie, dans l'ordre de la spec (série, rang, titres, puis badges), tous décidés par le serveur,
 * comme sur le mobile : le jour de série ouvert (`streakDay`), le palier d'Elo avant / après, les titres des paliers
 * atteints (`mastery.reachedTitles`) et les badges du duel. Un entraînement contre le bot ne débloque rien.
 */
function unlocksOf(result: ResultScreen): Unlock[] {
  const unlocks: Unlock[] = result.streakDay ? [{ kind: 'streak', days: result.streakDay }] : []
  const elo = result.elo
  if (elo?.rated && elo.ratingChange > 0) {
    const from = tierOf(elo.rating - elo.ratingChange)
    const tier = tierOf(elo.rating)
    if (from !== tier) unlocks.push({ kind: 'rank', from, tier })
  }
  for (const reached of result.mastery?.reachedTitles ?? []) unlocks.push({ kind: 'title', tier: reached.tier, title: reached.title })
  for (const badge of result.badges) unlocks.push({ kind: 'badge', badge })
  return unlocks
}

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
 * la séquence de déblocages (rang, titres), à balayer, puis le résultat ; ensuite (historique, rechargement, retour),
 * le résultat seul. Bilan et manches sont relus en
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
          description={t('home.errorText')}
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
  const language = useLanguageStore((state) => state.language)
  const shareLink = useShare()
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
  const wear = useWearTitle()
  const [wornTier, setWornTier] = useState<MasteryTier | null>(null)
  const training = useStartTraining({ replace: true })
  const matchmaking = useStartMatchmaking({ replace: true })
  const difficulty = useBotDifficulty((state) => state.difficulty)
  const rematch = useRematchRequest({ opponentId, topicId: topic.topicId, gameId })
  const block = useBlockPlayer({ playerId: opponentId ?? '', pseudonym: opponentName })
  const confirmBlock = useConfirmBlock()
  const [step, setStep] = useState(0)
  const [sequenceDone, setSequenceDone] = useState(!celebrate)
  // Pages verticales du résultat : 0 le résultat, 1 Détails du duel (`resultat.md` § 6, comme le mobile).
  const [page, setPage] = useState<0 | 1>(0)
  // Zone des pages trop courte (iPhone Duo plié) : résultat compact (`resultat.md` § 4 bis).
  const [pagesRef, compact] = useCompactHeight(COMPACT_RESULT_HEIGHT)
  const regular = useRegular()
  const [reportOpen, setReportOpen] = useState(false)
  const [questionReport, setQuestionReport] = useState<{ round: ReviewRound; index: number; count: number } | null>(null)
  const [reportedRounds, setReportedRounds] = useState<readonly number[]>([])

  // Elo du bilan de la partie, à défaut l'Elo courant (le serveur choisit) ; le cadre de rang s'en déduit.
  const rating = data.elo?.rating ?? me.rating ?? 0
  const myTier = data.elo || me.rating !== null ? tierOf(rating) : undefined
  const opponentRating = data.elo?.opponentRated ? data.elo.opponentRating : null
  const opponentTier = opponentRating === null ? undefined : tierOf(opponentRating)
  const unlocks = celebrate && !sequenceDone ? unlocksOf(data) : []
  const mastery = data.mastery

  const quit = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.topic(topic.topicId), { replace: true }))

  // ─── Séquence de déblocages : un plein écran par déblocage, à balayer ───
  if (unlocks.length > 0) {
    const index = Math.min(step, unlocks.length - 1)
    const current = unlocks[index]
    const last = index === unlocks.length - 1
    const share = () => {
      const text =
        current?.kind === 'streak'
          ? t('result.shareStreak', { days: current.days })
          : current?.kind === 'rank'
            ? t('result.shareRank', { tier: tokens.tier[current.tier].label })
            : current?.kind === 'badge'
              ? t('result.shareBadge', { badge: badgeUnlockOf(current.badge, t).name })
              : t('result.shareTitle', { topic: topic.name })
      // Lien universel du sujet (`partage.md` § 4).
      shareLink({ kind: 'topic', id: topic.topicId, title: t('profile.share'), text })
    }
    const slideOf = (unlock: Unlock): ReactNode => {
      if (unlock.kind === 'streak') return <StreakUnlock days={unlock.days} nextRule={nextStreakMilestone(unlock.days) === 7 ? t('result.streakMicah') : undefined} />
      if (unlock.kind === 'rank') {
        const next = ORDER[ORDER.indexOf(unlock.tier) + 1]
        return (
          <RankPromotion
            from={unlock.from}
            tier={unlock.tier}
            next={next}
            name={myName}
            src={myAvatar}
            text={t('result.rankText')}
            nextRule={next ? t('result.rankNext', { elo: formatNumber(tokens.tier[next].minElo, language) }) : undefined}
          />
        )
      }
      if (unlock.kind === 'badge') {
        const shown = badgeUnlockOf(unlock.badge, t)
        return <BadgeUnlock tier={unlock.badge.tier} badge={shown.name} family={shown.family} icon={shown.icon} text={shown.text} />
      }
      // Le dernier palier atteint est celui de la maîtrise : son suivant et l'XP qui y mène viennent du serveur.
      const reached = mastery?.tier === unlock.tier
      const next = reached ? (mastery?.nextTier ?? undefined) : undefined
      return (
        <TitleUnlock
          tier={unlock.tier}
          title={titleLabel({ tier: unlock.tier, topicName: topic.name, custom: unlock.title }, language)}
          topic={topic.name}
          text={t('result.titleText')}
          next={next}
          nextRule={next && mastery ? t('result.titleNext', { xp: formatNumber(mastery.xp + mastery.remainingXp, language) }) : undefined}
          worn={wornTier === unlock.tier}
          onWear={() => wear.mutate({ topicId: topic.topicId, tier: unlock.tier }, { onSuccess: () => setWornTier(unlock.tier) })}
        />
      )
    }
    return (
      <UnlockSequence
        step={index}
        steps={unlocks.length}
        last={last}
        slides={unlocks.map(slideOf)}
        onStepChange={setStep}
        onContinue={() => (last ? setSequenceDone(true) : setStep(index + 1))}
        onSkip={() => setSequenceDone(true)}
        onShare={share}
      />
    )
  }

  // ─── Résultat ───
  const next = myTier ? ORDER[ORDER.indexOf(myTier) + 1] : undefined
  const nextElo = next
    ? tokens.tier[next].minElo > rating
      ? t('result.nextEloLeft', { tier: tokens.tier[next].label, elo: formatNumber(tokens.tier[next].minElo, language), left: formatNumber(tokens.tier[next].minElo - rating, language) })
      : t('result.nextElo', { tier: tokens.tier[next].label, elo: formatNumber(tokens.tier[next].minElo, language) })
    : undefined
  const hasReview = !cancelled && data.rounds.length > 0
  // Un compte supprimé n'a plus de carte : ni fiche, ni signalement, ni revanche.
  const canReport = !bot && !cancelled && opponentId !== null
  const botLevel = t(data.botDifficulty === 'EASY' ? 'result.botEasy' : data.botDifficulty === 'HARD' ? 'result.botHard' : 'result.botNormal')

  // Résultat (en-tête, Elo, maîtrise, actions) : page 1 du pager, ou volet gauche en largeur « regular ».
  const summary = (
    <div className={cn('flex min-h-0 flex-1 flex-col justify-between px-4 pb-2', compact ? 'gap-5' : 'gap-4')}>
      <ResultHeader
        outcome={cancelled ? 'draw' : outcome}
        topic={topic.name}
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
          meta: bot ? botLevel : undefined,
          premium: opponent?.player.premium ?? false,
          // Le robot et un compte supprimé n'ont pas de fiche.
          onOpen: opponentId ? () => identity.open(opponentId) : undefined,
        }}
      />
      {bot || cancelled ? (
        <Notice tone="training" title={t(cancelled ? 'result.cancelled' : 'result.training')} message={t(cancelled ? 'result.cancelledText' : 'result.trainingText')} />
      ) : (
        // Écran court : l'Elo et la maîtrise côte à côte (`resultat.md` § 4 bis), sans jamais passer à la ligne : la page ne défile pas (2026-11-15). Le delta de l'Elo est sous l'Elo pour tenir.
        <div className={compact ? 'flex items-center justify-between gap-3' : 'contents'}>
          {/* Écran court : sans le prochain rang, la place manque (2026-11-14). */}
          <EloSummary compact={compact} elo={rating} delta={data.elo?.rated ? data.elo.ratingChange : 0} next={compact ? undefined : nextElo} />
          <MasteryRing
            tier={mastery ? tokens.tier[mastery.tier].label : '—'}
            next={mastery?.nextTier ? tokens.tier[mastery.nextTier].label : undefined}
            gained={mastery?.xpGained ?? 0}
            remaining={mastery?.remainingXp ?? 0}
            size={compact ? 104 : 150}
            compact={compact}
            state={data.reward === null ? 'pending' : 'done'}
          />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        {bot ? (
          <Button full icon={LightningIcon} loading={training.isPending} onClick={() => training.start(topic.topicId, difficulty)}>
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
        <Button variant="gray" tone="neutral" full loading={matchmaking.isPending} onClick={() => matchmaking.start(topic.topicId)}>
          {t('result.newOpponent')}
        </Button>
      </div>
    </div>
  )
  const review = (
    <DuelReview
      compact={compact}
      rounds={data.rounds}
      myName={myName}
      opponentName={opponentName}
      reported={reportedRounds}
      onReport={(round, index, count) => setQuestionReport({ round, index, count })}
    />
  )

  return (
    <Screen
      overlay={
        <>
          {hasReview && (
            <ReportQuestionSheet
              key={questionReport ? `question-${questionReport.index}` : 'question'}
              open={questionReport !== null}
              onClose={() => setQuestionReport(null)}
              questionId={questionReport?.round.question.questionId ?? null}
              gameId={gameId}
              hasImage={Boolean(questionReport?.round.question.imageUrl)}
              subtitle={questionReport ? t('result.questionOf', { index: questionReport.index + 1, total: questionReport.count }) : ''}
              onSent={() => questionReport && setReportedRounds([...reportedRounds, questionReport.index])}
            />
          )}
          {canReport && opponentId && (
            <ReportPlayerSheet
              key={String(reportOpen)}
              open={reportOpen}
              onClose={() => setReportOpen(false)}
              playerId={opponentId}
              name={opponentName}
              gameId={gameId}
              subtitle={t('result.reportContext', { topic: topic.name })}
              onBlock={() => confirmBlock(opponentName, () => block.block(true))}
            />
          )}
        </>
      }
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[var(--jo-size-top-bar)] flex-none items-center justify-between px-2">
          <div className="flex gap-1">
            {canReport && <IconButton icon={FlagIcon} label={t('result.reportPlayer', { name: opponentName })} variant="plain" tone="neutral" onClick={() => setReportOpen(true)} />}
          </div>
          <IconButton icon={XIcon} label={t('result.quit')} variant="plain" tone="neutral" onClick={quit} />
        </div>
        <div ref={pagesRef} className="min-h-0 flex-1">
        {regular && hasReview ? (
          // Largeur « regular » (cadre paysage, tablette en paysage, 2026-11-16, `resultat.md` § 4 ter) : deux volets,
          // le résultat à gauche, les Détails du duel ouverts à droite ; ni pager ni bandeau à glisser.
          <div className="grid h-full grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            <div className="flex h-full min-h-0 flex-col overflow-hidden">{summary}</div>
            <div className="min-h-0 border-l border-jo-border pt-1">{review}</div>
          </div>
        ) : (
        <ResultPages page={page} onPageChange={setPage} enabled={hasReview}>
        {/* Page 1 : jamais de défilement ni de débordement, le geste vertical ouvre les détails. */}
        <div className={cn('flex h-full flex-col overflow-hidden', !hasReview && 'pb-2')}>
        {summary}
        {/* Bandeau : annonce la page Détails du duel ; un tap y descend, comme le glissé vers le haut. */}
        {hasReview && (
          <SwipeHint
            direction="up"
            title={t('result.details')}
            hint={t('result.swipeUp')}
            label={t('result.openDetails')}
            onClick={() => setPage(1)}
            className="flex-none pt-3 pb-2"
          />
        )}
        </div>
        {hasReview ? review : null}
        </ResultPages>
        )}
        </div>
      </div>
    </Screen>
  )
}
