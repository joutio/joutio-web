import { Outlet } from 'react-router-dom'
import { AcceptedChallengeRuntime, RematchHost } from '@/features/challenges'
import { NotificationsRuntime } from '@/features/notifications'
import { OngoingRuntime } from '@/features/ongoing'
import { PremiumHost } from '@/features/premium'

/**
 * App connectée, montée une fois sous la session (dont le temps réel, `useRealtime`) : les notifications reçues s'annoncent en
 * toast, un défi accepté ouvre son salon, la revanche reçue s'ouvre au-dessus de toute page, la feuille Premium s'ouvre de partout et le bandeau
 * « Partie en cours » suit la coque. Aucun polling.
 */
export function PersonalRuntime() {
  return (
    <>
      <OngoingRuntime>
        <Outlet />
      </OngoingRuntime>
      <NotificationsRuntime />
      <AcceptedChallengeRuntime />
      {/* Revanche reçue, au-dessus de toute page (sauf pendant un duel). */}
      <RematchHost />
      <PremiumHost />
    </>
  )
}
