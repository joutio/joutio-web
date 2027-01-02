import { isBonusRound, ROUNDS, useResultPresence, useResultScreen, type ResultScreen, type ReviewRound } from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { errorText } from '@/shared/error'
import { FlagIcon, GiftIcon, LightningIcon, SmileyIcon, TrophyIcon, UserCircleIcon, WarningCircleIcon, XIcon } from '@phosphor-icons/react'
import { useEffect, useRef, useState } from 'react'
import { Outlet, useLocation, useMatch, useNavigate, useParams } from 'react-router-dom'
import { useBlockPlayer, useConfirmBlock } from '@/features/block'
import { useChat } from '@/features/chat'
import { useGuest, usePlayerIdentity } from '@/features/me'
import { useBotDifficulty, useStartMatchmaking, useStartTraining } from '@/features/play'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { ROUTES } from '@/shared/routes'
import { botTier, playerTier, tierOf } from '@/shared/tier'
import {
  Button,
  EmptyState,
  BarButton,
  IconButton,
  Logo,
  Notice,
  ResultHeader,
  ResultPages,
  ResultProgress,
  Screen,
  SwipeHint,
  tokens,
  useHeight,
  useRegular,
  type MatchOutcome,
  type RoundResult,
  type TierCode,
} from '@/ui'
import { useRematchRequest } from '../hooks/use-result'
import { celebrated } from '../lib/celebrated'
import { DuelReview } from './duel-review'
import { unlocksOf } from '../lib/unlocks'
import type { ResultReportContext } from './report-pages'

/** Hauteur des pages sous laquelle le résultat passe en compact (`resultat.md` § 4 bis) : l'iPhone Duo plié y passe. */
const COMPACT_RESULT_HEIGHT = 690
/** Sous cette hauteur (iPhone Duo plié), Interagir devient une icône à gauche de Revanche. */
const SHORT_RESULT_HEIGHT = 600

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
 * REST (la partie est terminée) ; la récompense est poussée par le serveur dès qu'elle est calculée. Une partie où joue un invité n'en a
 * pas : il peut garder son score en créant son compte, son adversaire inscrit lit « Partie amicale » (§ 5 bis).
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
  // L'écran vient du serveur, relu à chaque part comptée de la récompense.
  const result = useResultScreen(gameId)
  useResultPresence(gameId)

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
  const askAccount = useGuest()
  const { topic, me, opponent } = data
  const myId = me.player.playerId
  const opponentId = opponent?.player.playerId ?? null
  const myName = playerName(me.player, t)
  const bot = data.botDifficulty !== null
  const cancelled = data.outcome === 'CANCELLED'
  const opponentName = bot ? t('duel.bot') : opponent ? playerName(opponent.player, t) : t('topic.opponent')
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
  // Zone des pages trop courte : résultat compact (`resultat.md` § 4 bis).
  const [pagesRef, pagesHeight] = useHeight()
  const compact = pagesHeight > 0 && pagesHeight < COMPACT_RESULT_HEIGHT
  const regular = useRegular()
  // Le cadre web en paysage est court aussi, mais garde le bouton entier.
  const iconOnly = pagesHeight > 0 && pagesHeight < SHORT_RESULT_HEIGHT && !regular
  const chatOpen = useMatch('/games/:gameId/result/chat') !== null
  const chat = useChat({
    place: { gameId },
    chat: data.chat,
    playerId: myId,
    names: { me: myName, opponent: opponentName },
    covered: chatOpen,
    onOpen: () => void navigate(ROUTES.resultChat(gameId)),
  })
  const [reportedRounds, setReportedRounds] = useState<readonly number[]>([])

  // Elo du bilan de la partie, à défaut l'Elo courant (le serveur choisit) ; le cadre de rang s'en déduit.
  const rating = data.elo?.rating ?? me.rating ?? 0
  const myTier = data.elo ? tierOf(rating) : playerTier(me)
  const opponentRating = data.elo?.opponentRated ? data.elo.opponentRating : null
  const ratedTier = opponentRating === null ? undefined : tierOf(opponentRating)
  // Le robot n'a pas d'Elo : son cadre suit sa difficulté. Une partie amicale n'a pas de bilan : l'Elo courant.
  const friendlyTier = data.friendly && opponent ? playerTier(opponent) : undefined
  const opponentTier = data.botDifficulty ? botTier(data.botDifficulty) : (ratedTier ?? friendlyTier)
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

  // Rejouer : la même partie contre le robot, la revanche sinon ; secondaire pour un invité, dont la première action est de garder son score.
  const replay = askAccount && ({ variant: 'gray', tone: 'neutral' } as const)
  const again = bot ? (
    <Button full {...replay} icon={LightningIcon} loading={training.isPending} disabled={matchmaking.isPending} onClick={() => training.start(topic.topicId, difficulty)}>
      {t('result.replay')}
    </Button>
  ) : (
    <Button full {...replay} icon={LightningIcon} loading={rematch.sending} disabled={rematch.state !== 'idle' || !opponentId} onClick={rematch.send}>
      {rematch.state === 'pending' && rematch.countdown
        ? t('result.rematchWaiting', { countdown: rematch.countdown })
        : rematch.state === 'refused'
          ? t('result.rematchRefused')
          : t('result.rematch')}
    </Button>
  )

  // Résultat (en-tête, Elo, maîtrise, actions) : page 1 du pager, ou volet gauche en largeur « regular ».
  const summary = (
    // Blocs également espacés (`resultat.md` § 4) : l'espace libre se partage entre eux.
    <div className="flex h-full min-h-0 flex-col justify-between gap-4 overflow-hidden px-4 pb-2">
      <ResultHeader
        className="contents"
        outcome={cancelled ? 'draw' : outcome}
        topic={compact ? undefined : topic.name}
        category={topic.category}
        official={topic.official}
        me={{
          name: myName,
          src: myAvatar,
          tier: myTier,
          score: data.myScore,
          streak: streakOf(data.rounds, 'myAnswer'),
          premium: me.player.premium,
          bubble: chat?.bubbles.me,
          onOpen: identity.open(myId),
        }}
        opponent={{
          name: opponentName,
          src: opponentAvatar,
          tier: opponentTier,
          score: data.opponentScore,
          streak: streakOf(data.rounds, 'opponentAnswer'),
          premium: opponent?.player.premium ?? false,
          here: chat ? data.opponentPresent : undefined,
          bubble: chat?.bubbles.opponent,
          // Le robot, un compte supprimé et un invité n'ont pas de fiche.
          onOpen: opponent?.player.guest ? undefined : identity.open(opponentId),
        }}
      />
      {bot || cancelled ? (
        <Notice tone="training" title={t(cancelled ? 'result.cancelled' : 'result.training')} message={t(cancelled ? 'result.cancelledText' : 'result.trainingText')} />
      ) : askAccount ? (
        <Notice tone="live" icon={TrophyIcon} title={t('guest.keepTitle')} message={t('guest.keepText')} />
      ) : data.friendly ? (
        <Notice tone="info" title={t('result.friendly')} message={t('result.friendlyText')} />
      ) : (
        <ResultProgress
          rank={{
            elo: rating,
            delta: data.elo?.rated ? data.elo.ratingChange : 0,
            rank: tokens.tier[rankTier].label,
            floor: tokens.tier[rankTier].minElo,
            next: nextRank,
          }}
          mastery={{
            tier: mastery ? tokens.tier[mastery.tier].label : '—',
            next: mastery?.nextTier ? tokens.tier[mastery.nextTier].label : undefined,
            gained: mastery?.xpGained ?? 0,
            remaining: mastery?.remainingXp ?? 0,
            state: data.gains === null ? 'pending' : 'done',
          }}
        />
      )}
      {/* Actions collées au bandeau : un seul bloc en bas, l'espace libre va aux autres (`resultat.md` § 4). */}
      <div className="grid flex-none grid-cols-1 gap-2">
        {askAccount ? (
          <div className="grid gap-2">
            <Button full icon={UserCircleIcon} onClick={() => askAccount('keep')}>
              {t('guest.createAccount')}
            </Button>
            {again}
          </div>
        ) : (
          <div className="@container grid gap-2">
            {chat && !iconOnly && (
              <Button variant="gray" tone="neutral" full icon={SmileyIcon} {...chat.interact}>
                {t('chat.interact')}
              </Button>
            )}
            <div className={chat && iconOnly ? 'grid grid-cols-2 gap-2 @min-[420px]:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)]' : 'grid grid-cols-2 gap-2'}>
              {/* Écran court et étroit : la place manque, Message mène aux mêmes emotes. */}
              {chat && iconOnly && <IconButton size="L" variant="gray" className="hidden @min-[420px]:grid" icon={SmileyIcon} label={t('chat.interact')} {...chat.interact} />}
              {again}
              <Button variant="gray" tone="neutral" full loading={matchmaking.isPending} disabled={training.isPending || rematch.sending} onClick={() => matchmaking.start(topic.topicId, { intro: true })}>
                {t('result.newOpponent')}
              </Button>
            </div>
          </div>
        )}
        {/* Bandeau : annonce la page Détails du duel ; un tap y descend, comme le glissé vers le haut. */}
        {!regular && (
          <SwipeHint
            direction="up"
            title={t('result.details')}
            hint={t('result.swipeUp')}
            label={t('result.openDetails')}
            onClick={() => setPage(1)}
          />
        )}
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
        <>
          {chat?.sheet}
          <Outlet
            context={
              {
                topicName: topic.name,
                rounds: data.rounds,
                opponent: canReport && opponentId ? { playerId: opponentId, name: opponentName } : null,
                onQuestionSent: (index) => setReportedRounds((reported) => [...reported, index]),
                onBlock: askAccount ? undefined : () => confirmBlock(opponentName, () => block.block(true)),
              } satisfies ResultReportContext
            }
          />
        </>
      }
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[var(--jo-size-top-bar)] flex-none items-center justify-between px-3">
          <div className="flex flex-none gap-2">
            {chat?.button}
            {canReport && <BarButton icon={FlagIcon} label={t('result.reportPlayer', { name: opponentName })} onClick={() => void navigate(ROUTES.reportResultPlayer(gameId))} />}
            {rewards > 0 && <BarButton icon={GiftIcon} label={t('result.rewards')} onClick={openRewards} />}
          </div>
          <BarButton icon={XIcon} label={t('result.quit')} onClick={quit} />
        </div>
        <div ref={pagesRef} className="min-h-0 flex-1">
        {regular ? (
          // Largeur « regular » (cadre paysage, tablette en paysage, 2026-11-16, `resultat.md` § 4 ter) : deux volets,
          // le résultat à gauche, les Détails du duel ouverts à droite ; ni pager ni bandeau à glisser.
          <div className="grid h-full grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
            {summary}
            <div className="min-h-0 border-l border-jo-border pt-1">{review}</div>
          </div>
        ) : (
        <ResultPages page={page} onPageChange={setPage}>
        {/* Page 1 : jamais de défilement ni de débordement, le geste vertical ouvre les détails. */}
        {summary}
        {review}
        </ResultPages>
        )}
        </div>
      </div>
    </Screen>
  )
}
