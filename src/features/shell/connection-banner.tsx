import { useConnectionStatus } from '@joutio/client/core'
import { useEffect, useState, type ReactNode } from 'react'
import { realtime } from '@/lib/realtime'
import { Banner, GlobalBannerContext, type BannerConnection } from '@/ui'

/** Durée d'affichage de « Connexion rétablie ». */
const RESTORED_MS = 2500

/**
 * Bande de connexion globale (`etats-systeme.md`) : réseau et temps réel. `Screen` la lit par `GlobalBannerContext` et
 * la place tout en haut ; les écrans immersifs (duel, matchmaking) l'ignorent.
 */
export function ConnectionBanner({ children }: { children: ReactNode }) {
  const status = useConnectionStatus()
  const [connection, setConnection] = useState<BannerConnection | null>(null)

  // État ajusté pendant le rendu (motif React « état dérivé ») : une perte s'affiche aussitôt, son retour se dit une fois.
  const next = status === 'offline' || status === 'reconnecting' ? status : status === 'online' && connection !== null ? 'restored' : connection
  if (next !== connection) setConnection(next)

  useEffect(() => {
    if (connection !== 'restored') return
    const timer = window.setTimeout(() => setConnection(null), RESTORED_MS)
    return () => window.clearTimeout(timer)
  }, [connection])

  return (
    <GlobalBannerContext.Provider value={connection && <Banner connection={connection} onRetry={realtime.restart} />}>{children}</GlobalBannerContext.Provider>
  )
}
