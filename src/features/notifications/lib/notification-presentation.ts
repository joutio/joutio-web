import { CheckIcon, FlagIcon, LightningIcon, ShieldWarningIcon, SwordIcon, UserPlusIcon, WarningIcon, XIcon, type Icon } from '@phosphor-icons/react'
import type { MessageKey } from '@/lib/i18n'
import type { NotificationItem, NotificationType } from '@joutio/client/account'

/** Pictogramme des notifications sans joueur (système, ou signalement : le BFF n'en donne jamais l'auteur). */
export const NOTIFICATION_ICONS: Record<NotificationType, Icon> = {
  FOLLOW: UserPlusIcon,
  CHALLENGE_RECEIVED: SwordIcon,
  CHALLENGE_DECLINED: XIcon,
  CHALLENGE_ACCEPTED: CheckIcon,
  WIZZ: LightningIcon,
  QUESTION_REPORTED: FlagIcon,
  TOPIC_UNPUBLISHED: WarningIcon,
  ACCOUNT_SUSPENDED: ShieldWarningIcon,
}

const TITLES: Record<NotificationType, MessageKey> = {
  FOLLOW: 'notifications.follow',
  CHALLENGE_RECEIVED: 'notifications.challenge',
  CHALLENGE_DECLINED: 'notifications.declined',
  CHALLENGE_ACCEPTED: 'notifications.accepted',
  WIZZ: 'notifications.wizz',
  QUESTION_REPORTED: 'notifications.reported',
  TOPIC_UNPUBLISHED: 'notifications.drafted',
  ACCOUNT_SUSPENDED: 'notifications.suspended',
}

/** Libellé d'une notification (boîte et toast) ; une revanche a le sien. */
export function notificationTitleKey(notification: Pick<NotificationItem, 'type' | 'gameId'>): MessageKey {
  return notification.type === 'CHALLENGE_RECEIVED' && notification.gameId ? 'notifications.rematch' : TITLES[notification.type]
}
