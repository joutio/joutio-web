import { useCommand } from '@joutio/client/core'
import { clearSession, revokeSession } from '@/lib/session'

/**
 * Déconnexion volontaire : révocation chez identity, puis purge locale même sans réponse. La purge change d'écran : elle
 * attend la durée minimale, le bouton pressé reste en attente jusque-là.
 */
export const useLogout = () => useCommand<void, void>(() => revokeSession(), { onSettled: clearSession })
