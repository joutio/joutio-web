import type { NotificationItem } from '@joutio/client/account'

export type NotificationDay = 'today' | 'week' | 'older'

/** Section d'une notification : aujourd'hui, les 6 jours précédents, puis plus ancien. */
export function dayOf(iso: string, now = new Date()): NotificationDay {
  const date = new Date(iso)
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  if (date >= start) return 'today'
  return start.getTime() - date.getTime() < 6 * 24 * 3_600_000 ? 'week' : 'older'
}

export const isExpired = (notification: Pick<NotificationItem, 'expiresAt'>, now: number) => Boolean(notification.expiresAt && Date.parse(notification.expiresAt) <= now)

/** Défi reçu encore à jouer : non lu et pas expiré. Il remonte en tête de sa section. */
export const awaitingAnswer = (notification: NotificationItem, now: number) =>
  notification.type === 'CHALLENGE_RECEIVED' && !notification.read && !isExpired(notification, now)
