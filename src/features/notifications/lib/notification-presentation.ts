import { ChatCircleIcon, CheckIcon, FlagIcon, LightningIcon, ShieldWarningIcon, SwordIcon, UserPlusIcon, UsersThreeIcon, WarningIcon, XIcon, type Icon } from '@phosphor-icons/react'
import type { MessageKey } from '@/lib/i18n'
import type { NotificationItem, NotificationType } from '@joutio/client/account'

/** Pictogramme des notifications sans joueur (système, ou signalement : le serveur n'en donne jamais l'auteur). */
export const NOTIFICATION_ICONS: Record<NotificationType, Icon> = {
  FOLLOW: UserPlusIcon,
  CHALLENGE_RECEIVED: SwordIcon,
  CHALLENGE_DECLINED: XIcon,
  CHALLENGE_ACCEPTED: CheckIcon,
  WIZZ: LightningIcon,
  OPPONENT_WAITING: LightningIcon,
  CHAT_MESSAGE: ChatCircleIcon,
  QUESTION_REPORTED: FlagIcon,
  TOPIC_UNPUBLISHED: WarningIcon,
  TOPIC_MEMBER_ADDED: UsersThreeIcon,
  ACCOUNT_SUSPENDED: ShieldWarningIcon,
  PLAYER_REPORTED: FlagIcon,
  PLAYER_REGISTERED: UserPlusIcon,
  CONTENT_NOTICE_RECEIVED: FlagIcon,
}

const TITLES: Record<NotificationType, MessageKey> = {
  FOLLOW: 'notifications.follow',
  CHALLENGE_RECEIVED: 'notifications.challenge',
  CHALLENGE_DECLINED: 'notifications.declined',
  CHALLENGE_ACCEPTED: 'notifications.accepted',
  WIZZ: 'notifications.wizz',
  OPPONENT_WAITING: 'notifications.opponentWaiting',
  CHAT_MESSAGE: 'notifications.message',
  QUESTION_REPORTED: 'notifications.reported',
  TOPIC_UNPUBLISHED: 'notifications.drafted',
  TOPIC_MEMBER_ADDED: 'notifications.teamAdded',
  ACCOUNT_SUSPENDED: 'notifications.suspended',
  PLAYER_REPORTED: 'notifications.playerReported',
  PLAYER_REGISTERED: 'notifications.playerRegistered',
  CONTENT_NOTICE_RECEIVED: 'notifications.contentReported',
}

/** Libellé d'une notification (boîte et toast) ; une revanche a le sien, une emote aussi. */
export function notificationTitleKey(notification: Pick<NotificationItem, 'type' | 'gameId' | 'topic' | 'emote'>): MessageKey {
  if (notification.type === 'TOPIC_MEMBER_ADDED' && !notification.topic) return 'notifications.teamAddedSomeTopic'
  if (notification.type === 'CHAT_MESSAGE' && notification.emote) return 'notifications.emote'
  return notification.type === 'CHALLENGE_RECEIVED' && notification.gameId ? 'notifications.rematch' : TITLES[notification.type]
}
