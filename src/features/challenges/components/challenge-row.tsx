import type { ChallengeItem } from '@joutio/client/game'
import { playerName } from '@joutio/client/player'
import { usePlayerIdentity } from '@/features/me'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { useDuration } from '@/shared/duration'
import { toastError } from '@/shared/error'
import { toast } from '@/shared/toast'
import { ChallengeListRow } from '@/ui'
import { useAcceptedChallengeStore } from '../accepted-challenge-store'
import { remindDelay, type ChallengeActions } from '../hooks/use-challenge-list'

/** Une action en cours sur ce défi. */
const pendingFor = (mutation: { isPending: boolean; variables?: { path: { challengeId: string } } }, challengeId: string) =>
  mutation.isPending && mutation.variables?.path.challengeId === challengeId

/** Un défi : le joueur, le sujet et le délai, puis deux actions (Refuser / Accepter, Annuler / Relancer). */
export function ChallengeRow({
  challenge,
  kind,
  last,
  now,
  actions: { accept, decline, cancel, remind },
  decliningAll = false,
}: {
  challenge: ChallengeItem
  kind: 'received' | 'sent'
  last: boolean
  now: number
  actions: ChallengeActions
  /** « Tout refuser » en cours : la ligne attend sans tourner. */
  decliningAll?: boolean
}) {
  const t = useT()
  const duration = useDuration()
  const identity = usePlayerIdentity()
  const follow = useAcceptedChallengeStore((state) => state.follow)
  const { challengeId, opponent, topic } = challenge
  const src = usePlayerAvatar(opponent)
  const path = { challengeId }
  const status =
    kind === 'received'
      ? t('challenges.expiresIn', { duration: duration(Date.parse(challenge.expiresAt) - now) })
      : t('challenges.waiting', { duration: duration(now - Date.parse(challenge.issuedAt)) })
  const common = { name: playerName(opponent, t), premium: opponent.premium, src, sub: t('common.dotPair', { a: topic.name, b: status }), onClick: opponent.guest ? undefined : identity.open(opponent.playerId), last }
  if (kind === 'received')
    return (
      <ChallengeListRow
        {...common}
        primary={{
          label: t('challenges.accept'),
          loading: pendingFor(accept, challengeId),
          disabled: accept.isPending || decliningAll,
          // Accepter : le salon naît ensuite chez matchmaking ; il s'ouvre dès qu'il existe (`AcceptedChallengeRuntime`).
          onClick: () => accept.mutate({ path }, { onSuccess: () => follow(challengeId), onError: (error) => toastError(error, t('challenges.acceptError')) }),
        }}
        secondary={{
          label: t('challenges.decline'),
          loading: !decliningAll && pendingFor(decline, challengeId),
          disabled: decline.isPending || decliningAll,
          onClick: () => decline.mutate({ path }, { onError: (error) => toastError(error, t('challenges.declineError')) }),
        }}
      />
    )
  const remindIn = remindDelay(challenge, now)
  return (
    <ChallengeListRow
      {...common}
      primaryVariant="tinted"
      // Relance au plus toutes les 10 min (`social.md` § 6) : le décompte s'affiche dans le bouton.
      primary={{
        label: remindIn > 0 ? t('challenges.remindIn', { duration: duration(remindIn) }) : t('challenges.remind'),
        loading: pendingFor(remind, challengeId),
        disabled: remindIn > 0 || remind.isPending,
        onClick: () =>
          remind.mutate(
            { path },
            { onSuccess: () => toast.success(t('challenges.reminded')), onError: (error) => toastError(error, t('challenges.remindError')) },
          ),
      }}
      secondary={{
        label: t('challenges.cancel'),
        loading: pendingFor(cancel, challengeId),
        disabled: cancel.isPending,
        onClick: () => cancel.mutate({ path }, { onError: (error) => toastError(error, t('challenges.cancelError')) }),
      }}
    />
  )
}
