import { useLiveSession } from '@joutio/client/me'
import { Outlet } from 'react-router-dom'
import { RematchHost, useChallengesBadge } from '@/features/challenges'
import { useNotificationsRuntime } from '@/features/notifications'
import { OngoingRuntime } from '@/features/ongoing'
import { PremiumHost } from '@/features/premium'
import { selectUserId, useSessionStore } from '@/lib/session'

/**
 * App connectée, montée une fois : la pastille de l'onglet Défis suit les salles, les notifications reçues s'annoncent
 * en toast. Les ressources se tiennent seules (catalogue) ; les listes sont relues quand une ressource du joueur
 * signale un changement (`useLiveSession`), et à l'ouverture. Aucun polling. Porte aussi la feuille Premium, ouverte de partout, et le bandeau « Partie en cours ».
 */
export function PersonalRuntime() {
  const userId = useSessionStore(selectUserId) ?? undefined
  useLiveSession(userId)
  useChallengesBadge()
  useNotificationsRuntime(userId)
  return (
    <>
      <OngoingRuntime>
        <Outlet />
      </OngoingRuntime>
      {/* Revanche reçue, au-dessus de toute page (sauf pendant un duel). */}
      <RematchHost />
      <PremiumHost />
    </>
  )
}
