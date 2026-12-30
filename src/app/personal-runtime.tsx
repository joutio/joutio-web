import { Outlet } from 'react-router-dom'
import { AcceptedChallengeRuntime, RematchHost } from '@/features/challenges'
import { NotificationsRuntime } from '@/features/notifications'
import { OngoingRuntime } from '@/features/ongoing'
import { ArrivalsRuntime } from '@/features/player'
import { PremiumHost } from '@/features/premium'

/**
 * App connectée, montée une fois sous la session (dont le temps réel, `useRealtime`) : les notifications reçues s'annoncent en
 * toast, comme l'arrivée en ligne d'un joueur suivi, un défi accepté ouvre son salon, la revanche reçue s'ouvre au-dessus de toute page, la feuille Premium s'ouvre de partout et le bandeau
 * « Partie en cours » suit la coque. Aucun polling.
 */
export function PersonalRuntime() {
  return (
    <>
      <OngoingRuntime>
        <Outlet />
      </OngoingRuntime>
      <NotificationsRuntime />
      <ArrivalsRuntime />
      <AcceptedChallengeRuntime />
      {/* Revanche reçue, au-dessus de toute page (sauf pendant un duel). */}
      <RematchHost />
      <PremiumHost />
    </>
  )
}
