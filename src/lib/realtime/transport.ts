import type { RealtimeTransport } from '@joutio/client/core'
import { subscribeStomp } from './stomp'

/** `RealtimeTransport` de `@joutio/client` sur la connexion STOMP unique. */
export const realtime: RealtimeTransport = {
  subscribe: (destination, onMessage, onConnect) =>
    subscribeStomp(destination, (message) => onMessage({ body: message.body }), onConnect),
}
