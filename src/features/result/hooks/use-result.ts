import { countdownOf, useAcceptedChallenge, useIssueChallenge, useSentChallenge, type ChallengeItem } from '@joutio/client/game'
import { useEffect, useState } from 'react'
import { useAcceptedChallengeStore } from '@/features/challenges'
import { useQuotaDialog } from '@/features/play'
import { useT } from '@/lib/i18n'
import { useServerNow } from '@/lib/realtime'
import { toast } from '@/shared/toast'
import { toastError } from '@/shared/error'

export type RematchState = 'idle' | 'pending' | 'refused'

/** Fin d'une revanche sans salon, à annoncer une fois ; `seq` distingue deux fins de même nature. */
interface RematchEnd {
  kind: 'refused' | 'expired'
  seq: number
}

/**
 * Revanche depuis le résultat ([défis](docs/api/parties.md#défis)), comme le mobile : un défi lancé avec la partie
 * d'origine, suivi dans l'écran Défis. Il attend dans `sent` (son échéance vient du serveur) ; accepté, il passe dans
 * `accepted` et `AcceptedChallengeRuntime` ouvre le salon dès `ROOM_OPENED` (ou annonce `FAILED`). Sorti de `sent` sans
 * être accepté, il a été refusé, ou il a expiré si son échéance est passée.
 */
export function useRematchRequest({ opponentId, topicId, gameId }: { opponentId: string | null; topicId: string; gameId: string }) {
  const t = useT()
  const quota = useQuotaDialog()
  const follow = useAcceptedChallengeStore((state) => state.follow)
  const issue = useIssueChallenge()
  const [challengeId, setChallengeId] = useState<string | null>(null)
  // Le défi tel qu'il attendait, gardé pour juger de sa fin quand il quitte `sent`.
  const [waiting, setWaiting] = useState<ChallengeItem | null>(null)
  const [end, setEnd] = useState<RematchEnd | null>(null)
  const sent = useSentChallenge(challengeId)
  const accepted = useAcceptedChallenge(challengeId)
  const now = useServerNow()

  // Transitions dérivées des listes de défis, ajustées pendant le rendu (aucun effet en cascade).
  if (challengeId !== null) {
    if (sent && sent !== waiting) setWaiting(sent)
    else if (accepted?.status === 'FAILED') {
      setChallengeId(null)
      setWaiting(null)
    } else if (!sent && !accepted && waiting) {
      setEnd({ kind: Date.parse(waiting.expiresAt) <= now ? 'expired' : 'refused', seq: (end?.seq ?? 0) + 1 })
      setChallengeId(null)
      setWaiting(null)
    }
  }

  useEffect(() => {
    if (end?.kind === 'expired') toast.info(t('result.rematchNoAnswer'), t('result.rematchNoAnswerText'))
    else if (end?.kind === 'refused') toast.info(t('result.rematchRefused'))
  }, [end, t])

  const state: RematchState = end?.kind === 'refused' ? 'refused' : challengeId || issue.isPending ? 'pending' : 'idle'
  const send = () => {
    if (state !== 'idle' || !opponentId) return
    issue.mutate(
      { body: { topicId, opponentId, gameId } },
      {
        onSuccess: ({ challengeId: issued }) => {
          setChallengeId(issued)
          follow(issued)
        },
        onError: (error) => quota(error) || toastError(error, t('result.rematchError')),
      },
    )
  }
  return { state, countdown: countdownOf(sent?.expiresAt, now, t), send, sending: issue.isPending }
}
