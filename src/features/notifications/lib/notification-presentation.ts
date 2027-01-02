import { ChatCircleIcon, CheckIcon, FlagIcon, LightningIcon, ShieldWarningIcon, SwordIcon, UserPlusIcon, UsersThreeIcon, WarningIcon, XIcon, type Icon } from '@phosphor-icons/react'
import { seekerNotice, type NotificationItem, type NotificationType } from '@joutio/client/account'
import { messageText } from '@joutio/client/chat'
import { playerName } from '@joutio/client/player'
import type { MessageKey, Translator } from '@/lib/i18n'

/** Pictogramme des notifications sans joueur (système, ou signalement : le serveur n'en donne jamais l'auteur). */
export const NOTIFICATION_ICONS: Record<NotificationType, Icon> = {
  FOLLOW: UserPlusIcon,
  CHALLENGE_RECEIVED: SwordIcon,
  CHALLENGE_DECLINED: XIcon,
  CHALLENGE_ACCEPTED: CheckIcon,
  WIZZ: LightningIcon,
  PLAYER_SEEKING: LightningIcon,
  CHAT_MESSAGE: ChatCircleIcon,
  QUESTION_REPORTED: FlagIcon,
  TOPIC_UNPUBLISHED: WarningIcon,
  TOPIC_MEMBER_ADDED: UsersThreeIcon,
  ACCOUNT_SUSPENDED: ShieldWarningIcon,
  PLAYER_REPORTED: FlagIcon,
  PLAYER_REGISTERED: UserPlusIcon,
  CONTENT_NOTICE_RECEIVED: FlagIcon,
}

const TITLES: Record<Exclude<NotificationType, 'PLAYER_SEEKING'>, MessageKey> = {
  FOLLOW: 'notifications.follow',
  CHALLENGE_RECEIVED: 'notifications.challenge',
  CHALLENGE_DECLINED: 'notifications.declined',
  CHALLENGE_ACCEPTED: 'notifications.accepted',
  WIZZ: 'notifications.wizz',
  CHAT_MESSAGE: 'notifications.message',
  QUESTION_REPORTED: 'notifications.reported',
  TOPIC_UNPUBLISHED: 'notifications.drafted',
  TOPIC_MEMBER_ADDED: 'notifications.teamAdded',
  ACCOUNT_SUSPENDED: 'notifications.suspended',
  PLAYER_REPORTED: 'notifications.playerReported',
  PLAYER_REGISTERED: 'notifications.playerRegistered',
  CONTENT_NOTICE_RECEIVED: 'notifications.contentReported',
}

/** Une revanche a son libellé, une emote aussi. */
function titleKeyOf(type: keyof typeof TITLES, notification: NotificationItem): MessageKey {
  if (type === 'TOPIC_MEMBER_ADDED' && !notification.topic) return 'notifications.teamAddedSomeTopic'
  if (type === 'CHAT_MESSAGE' && notification.emote) return 'notifications.emote'
  return type === 'CHALLENGE_RECEIVED' && notification.gameId ? 'notifications.rematch' : TITLES[type]
}

/** Le joueur à l'origine d'une notification. */
export const actorNameOf = ({ actor }: NotificationItem, t: Translator) => (actor ? playerName(actor, t) : t('notifications.somePlayer'))

/** Ce que dit une notification, dans la boîte comme en toast. `body` : le sujet de ceux qui cherchent. */
export function notificationText(notification: NotificationItem, t: Translator): { title: string; body?: string } {
  if (notification.type === 'PLAYER_SEEKING') return seekerNotice(notification, t)
  const values = { name: actorNameOf(notification, t), topic: notification.topic?.name ?? '', message: messageText(notification, t) }
  return { title: t(titleKeyOf(notification.type, notification), values) }
}

/** L'identifiant du toast : une alerte n'en a qu'un, que chaque nouveau joueur met à jour. */
export const toastIdOf = ({ type, sourceId, notificationId }: Pick<NotificationItem, 'type' | 'sourceId' | 'notificationId'>) =>
  `notification:${type === 'PLAYER_SEEKING' ? sourceId : notificationId}`
