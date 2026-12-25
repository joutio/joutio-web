import { createRealtime } from '@joutio/client/core'
import { config } from '../config'
import { sessionGateway } from '../session/session-gateway'

export * from './server-clock'

/** La connexion temps réel de l'onglet ; `useRealtime` l'ouvre et la ferme. */
export const realtime = createRealtime({
  url: config.wsUrl,
  accessToken: sessionGateway.getAccessToken,
})
