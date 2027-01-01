import { Outlet } from 'react-router-dom'
import { AcceptedChallengeRuntime, RematchHost } from '@/features/challenges'
import { NotificationsRuntime } from '@/features/notifications'
import { OngoingRuntime } from '@/features/ongoing'
import { ArrivalsRuntime } from '@/features/player'
import { QuickMatchHost } from '@/features/play'
import { PremiumHost } from '@/features/premium'

/**
 * App connectée, montée une fois sous la session (dont le temps réel, `useRealtime`) : les notifications reçues s'annoncent en
 * toast, comme l'arrivée en ligne d'un joueur suivi, un défi accepté ouvre son salon, la revanche reçue s'ouvre au-dessus de toute page, l'adversaire d'une partie rapide s'ouvre de partout comme la feuille Premium et le bandeau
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
      <QuickMatchHost />
      <PremiumHost />
    </>
  )
}
