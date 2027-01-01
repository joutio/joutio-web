import { useAcceptChallenge, useDeclineChallenge } from '@joutio/client/game'
import { useShellScreen } from '@joutio/client/home'
import { useEffect, useState } from 'react'
import { useT } from '@/lib/i18n'
import { readServerNow } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { useToastStore } from '@/shared/toast'
import { RematchPrompt } from '@/ui'
import { useAcceptedChallengeStore } from '../accepted-challenge-store'
import { toastError } from '@/shared/error'

/** Secondes avant l'échéance de la proposition (horloge serveur), pour l'affichage seulement. */
function useSecondsUntil(at: string | undefined) {
  const [now, setNow] = useState(readServerNow)
  useEffect(() => {
    if (!at) return
    const timer = window.setInterval(() => setNow(readServerNow()), 250)
    return () => window.clearInterval(timer)
  }, [at])
  return at ? Math.max(0, Math.ceil((Date.parse(at) - now) / 1000)) : 0
}

/**
 * Revanche reçue (`resultat.md` § 6, `incomingRematch` de la coque) : `RematchPrompt` sur un voile, au-dessus de toute
 * page. Jamais pendant un duel (toasts suspendus) : la demande attend la fin s'il reste du temps. Accepter suit le défi
 * jusqu'à son salon (`AcceptedChallengeRuntime`) ; refuser, ou laisser filer l'échéance, ferme la proposition.
 */
export function RematchHost() {
  const t = useT()
  const immersive = useToastStore((state) => state.suppressed > 0)
  const request = useShellScreen().data?.incomingRematch
  const seconds = useSecondsUntil(request?.expiresAt)
  const src = usePlayerAvatar(request?.challenger)
  const accept = useAcceptChallenge()
  const decline = useDeclineChallenge()
  const follow = useAcceptedChallengeStore((state) => state.follow)

  if (!request || immersive || seconds <= 0) return null
  const path = { challengeId: request.challengeId }
  return (
    <div className="fixed inset-0 z-50 grid place-items-center px-4">
      <div aria-hidden className="absolute inset-0 bg-jo-scrim" />
      <RematchPrompt
        className="relative w-full max-w-[360px]"
        name={request.challenger.pseudonym}
        premium={request.challenger.premium}
        src={src}
        topic={request.topic.name}
        category={request.topic.category}
        pictogram={request.topic.pictogramUrl ?? undefined}
        official={request.topic.official}
        seconds={seconds}
        onAccept={() => accept.mutate({ path }, { onSuccess: () => follow(request.challengeId), onError: (error) => toastError(error, t('challenges.acceptError')) })}
        onDecline={() => decline.mutate({ path }, { onError: (error) => toastError(error, t('challenges.declineError')) })}
      />
    </div>
  )
}
