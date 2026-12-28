import { premiumOfferOf, quotaProblemOf, quotaRefusalOf, useSettingsScreen, useUpdateAutoTrain } from '@joutio/client/account'
import { BOT_DIFFICULTIES, useCreateRoom, useIssueChallenge, useCreateMatchmaking, type BotDifficulty } from '@joutio/client/game'
import { useVersusTransition } from '@/features/duel'
import type { TopicItem } from '@joutio/client/topics'
import { LightningIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { create } from 'zustand'
import { showPremium } from '@/features/premium'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { useSearchTransition, type SearchedTopic } from '../lib/search-transition'
import { toast } from '@/shared/toast'
import { toastError } from '@/shared/error'

/** Le sujet d'un lancement : son identifiant, et son nom pour les feuilles et les toasts. */
export type PlayTopic = Pick<TopicItem, 'topicId' | 'name'>

/** Suite donnée par l'écran appelant (fermer une feuille) une fois l'action acceptée. */
/** `onLeave` : l'écran est quitté depuis un refus de plafond, ses feuilles se ferment. */
type Then = { onSuccess?: () => void; onLeave?: () => void }

/** Remplacer l'écran courant (« Rejouer » depuis un résultat) au lieu d'empiler : Quitter ne ramène pas à l'ancien résultat. */
type LaunchOptions = { replace?: boolean }

/* ───────────── Difficulté du robot (mémoire locale à l'appareil, `lancer-partie.md` § 4) ───────────── */

const DIFFICULTY_KEY = 'joutio.botDifficulty'
const storedDifficulty = (): BotDifficulty => {
  try {
    return BOT_DIFFICULTIES.find((value) => value === localStorage.getItem(DIFFICULTY_KEY)) ?? 'NORMAL'
  } catch {
    return 'NORMAL'
  }
}

export const useBotDifficulty = create<{ difficulty: BotDifficulty; set: (difficulty: BotDifficulty) => void }>((set) => ({
  difficulty: storedDifficulty(),
  set: (difficulty) => {
    set({ difficulty })
    try {
      localStorage.setItem(DIFFICULTY_KEY, difficulty)
    } catch {
      // Stockage indisponible : la difficulté vaut pour la session.
    }
  },
}))

/* ───────────── Préférence « entraînement si aucun adversaire » (réglages, `matchmaking.md` § 5) ───────────── */

/** Lue dans les réglages, vraie par défaut ; un refus s'affiche en toast, les réglages se relisent sur `SETTINGS`. */
export function useAutoTrain() {
  const t = useT()
  const settings = useSettingsScreen()
  const command = useUpdateAutoTrain()
  return {
    enabled: settings.data?.autoTrainOnTimeout ?? true,
    pending: command.isPending,
    set: (enabled: boolean) => command.mutate({ body: { enabled } }, { onError: (error) => toastError(error, t('play.settingError')) }),
  }
}

/* ───────────── Lancements ───────────── */

/**
 * Limite atteinte (`defis.md` § 3) : `Dialog` Voir mes défis, Passer Premium (quand Premium monte le plafond), Fermer.
 * Le plafond vient du refus. Vrai si l'erreur était un dépassement (défis en attente ou salons ouverts), déjà affiché.
 */
export function useQuotaDialog() {
  const t = useT()
  const navigate = useNavigate()
  return (error: unknown, onLeave?: () => void) => {
    const refusal = quotaRefusalOf(error)
    if (refusal?.problem !== 'challenges' && refusal?.problem !== 'rooms') return false
    const rooms = refusal.problem === 'rooms'
    const offer = premiumOfferOf(error)
    showDialog({
      title: t(rooms ? 'play.roomQuotaTitle' : 'play.challengeQuotaTitle'),
      message: t(rooms ? 'play.roomQuotaText' : 'play.challengeQuotaText', { limit: refusal.limit }),
      icon: LightningIcon,
      tone: 'accent',
      actions: [
        {
          label: t('play.seeChallenges'),
          variant: 'filled',
          tone: 'accent',
          onClick: () => {
            onLeave?.()
            void navigate(ROUTES.challengesTab('sent'))
          },
        },
        ...(offer ? [{ label: t('play.goPremium'), variant: 'tinted' as const, tone: 'accent' as const, onClick: () => showPremium(offer) }] : []),
        { label: t('play.close'), variant: 'plain', tone: 'neutral' },
      ],
    })
    return true
  }
}

/** Échec de création d'un salon bot : garde-fou anti-spam identique pour tous (P22), Premium n'y change rien. */
export function useBotRoomError() {
  const t = useT()
  return (error: unknown) =>
    quotaProblemOf(error) === 'rooms' ? toast.error(t('play.botQuotaError'), t('play.botQuotaText')) : toastError(error, t('play.trainingError'))
}

/** Entraînement contre le robot : le face-à-face se ferme, le salon bot se prépare, puis le duel s'ouvre. */
export function useStartTraining({ replace = false }: LaunchOptions = {}) {
  const startFromRoom = useVersusTransition((versus) => versus.startFromRoom)
  const onError = useBotRoomError()
  const create = useCreateRoom()
  return {
    isPending: create.isPending,
    start: (topicId: string, difficulty: BotDifficulty, then: Then = {}) =>
      create.mutate(
        { body: { topicId, type: 'BOT', difficulty } },
        {
          onSuccess: ({ roomId }) => {
            then.onSuccess?.()
            startFromRoom(roomId, { replace })
          },
          onError,
        },
      ),
  }
}

/**
 * « Défier le monde » : la recherche est créée, puis son écran s'ouvre et la démarre. Depuis la fiche sujet (`intro`), `SearchIntro`
 * couvre l'attente : la feuille se ferme tout de suite, et un échec rouvre les volets sur la fiche avec un toast.
 */
export function useStartMatchmaking({ replace = false }: LaunchOptions = {}) {
  const navigate = useNavigate()
  const t = useT()
  const start = useCreateMatchmaking()
  const transition = useSearchTransition()
  return {
    isPending: start.isPending,
    start: (topicId: string, { intro, ...then }: Then & { intro?: SearchedTopic } = {}) => {
      const launch = () =>
        // `mutateAsync` : la suite est jouée même si la fiche a été quittée entre-temps.
        void start.mutateAsync({ body: { topicId } }).then(
          ({ matchmakingId }) => {
            if (intro) transition.created()
            else then.onSuccess?.()
            void navigate(ROUTES.play(matchmakingId), { replace })
          },
          (error) => {
            const report = () => toastError(error, t('play.matchmakingError'))
            if (intro) transition.fail(report)
            else report()
          },
        )
      if (!intro) return launch()
      transition.start(intro, launch)
      then.onSuccess?.()
    },
  }
}

/** Salon partagé par lien : il s'ouvre dès que le serveur renvoie son identifiant. */
export function useCreatePrivateRoom() {
  const navigate = useNavigate()
  const t = useT()
  const quota = useQuotaDialog()
  const create = useCreateRoom()
  return {
    isPending: create.isPending,
    start: (topicId: string, then: Then = {}) =>
      create.mutate(
        { body: { topicId, type: 'SHARED', difficulty: null } },
        {
          onSuccess: ({ roomId }) => {
            then.onSuccess?.()
            void navigate(ROUTES.room(roomId))
          },
          onError: (error) => quota(error, then.onLeave) || toastError(error, t('play.roomError')),
        },
      ),
  }
}

/** Défi nominatif : il rejoint les défis envoyés (écran Défis, signal `CHALLENGES`). */
export function useChallengePlayer() {
  const t = useT()
  const quota = useQuotaDialog()
  const issue = useIssueChallenge()
  return {
    isPending: issue.isPending,
    opponentId: issue.isPending ? issue.variables?.body.opponentId : undefined,
    start: ({ topic, opponent }: { topic: PlayTopic; opponent: { playerId: string; pseudonym: string } }, then: Then = {}) =>
      issue.mutate(
        { body: { topicId: topic.topicId, opponentId: opponent.playerId, gameId: null } },
        {
          onSuccess: () => {
            then.onSuccess?.()
            toast.success(t('play.challengeSent'), t('common.dotPair', { a: opponent.pseudonym, b: topic.name }))
          },
          onError: (error) => quota(error, then.onLeave) || toastError(error, t('play.challengeError')),
        },
      ),
  }
}
