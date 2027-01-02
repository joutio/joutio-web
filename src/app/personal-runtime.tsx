import { Outlet } from 'react-router-dom'
import { AcceptedChallengeRuntime, RematchHost } from '@/features/challenges'
import { useGuest } from '@/features/me'
import { NotificationsRuntime } from '@/features/notifications'
import { OngoingRuntime } from '@/features/ongoing'
import { ArrivalsRuntime } from '@/features/player'
import { PremiumHost } from '@/features/premium'

/**
 * App connectée, montée une fois sous la session (dont le temps réel, `useRealtime`) : le bandeau « Partie en cours » suit la coque,
 * un défi accepté ouvre son salon, la revanche reçue s'ouvre au-dessus de toute page. Un joueur inscrit a aussi ses notifications et
 * l'arrivée en ligne d'un joueur suivi, annoncées en toast, et la feuille Premium. Aucun polling.
 */
export function PersonalRuntime() {
  const guest = useGuest() !== undefined
  return (
    <>
      <OngoingRuntime>
        <Outlet />
      </OngoingRuntime>
      <AcceptedChallengeRuntime />
      {/* Revanche reçue, au-dessus de toute page (sauf pendant un duel). */}
      <RematchHost />
      {!guest && (
        <>
          <NotificationsRuntime />
          <ArrivalsRuntime />
          <PremiumHost />
        </>
      )}
    </>
  )
}
