import { createJoutioQueryClient, JoutioClientProvider } from '@joutio/client/core'
import { useState, type ReactNode } from 'react'
import { RouterProvider } from 'react-router-dom'
import { http } from '@/lib/api'
import { realtime } from '@/lib/realtime'
import { selectUserId, useSessionRefresh, useSessionStore } from '@/lib/session'
import { useApplyTheme } from '@/lib/theme'
import { useAppVisible, useScreenVisible } from '@/lib/visibility'
import { PlatformContext } from '@/ui'
import { router } from './router'

const clock = () => Date.now()

/**
 * Racine de `@joutio/client` : client HTTP, transport STOMP, horloge, visibilité de l'onglet et des écrans, et un cache
 * **par session** : un autre compte ne voit jamais les données du précédent, sans que l'app touche au cache.
 */
function JoutioRoot({ children }: { children: ReactNode }) {
  const userId = useSessionStore(selectUserId)
  const [cache, setCache] = useState(() => ({ userId, client: createJoutioQueryClient() }))
  if (cache.userId !== userId) setCache({ userId, client: createJoutioQueryClient() })
  return (
    <JoutioClientProvider
      http={http}
      realtime={realtime}
      clock={clock}
      useScreenVisible={useScreenVisible}
      useAppVisible={useAppVisible}
      queryClient={cache.client}
    >
      {children}
    </JoutioClientProvider>
  )
}

export function App() {
  useApplyTheme()
  useSessionRefresh()
  return (
    <JoutioRoot>
      {/* Les compositions du lab ne branchent sur la plateforme que pour les écarts web (web.md § 3). */}
      <PlatformContext.Provider value="web">
        <RouterProvider router={router} />
      </PlatformContext.Provider>
    </JoutioRoot>
  )
}
