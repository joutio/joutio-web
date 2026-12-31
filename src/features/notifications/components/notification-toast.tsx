import type { NotificationItem } from '@joutio/client/account'
import { messageText } from '@joutio/client/chat'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { Toast } from '@/ui'
import { NOTIFICATION_ICONS, notificationTitleKey } from '../lib/notification-presentation'

/** Toast d'une notification reçue : avatar du joueur à l'origine (ou pictogramme), même libellé que la boîte ; touchable. */
export function NotificationToast({ notification, onOpen }: { notification: NotificationItem; onOpen: () => void }) {
  const t = useT()
  const { actor } = notification
  const src = usePlayerAvatar(actor)
  const name = actor?.pseudonym ?? t('notifications.somePlayer')
  return (
    <Toast
      title={t(notificationTitleKey(notification), { name, topic: notification.topic?.name ?? '', message: messageText(notification, t) })}
      icon={NOTIFICATION_ICONS[notification.type]}
      actor={actor ? { name, src } : undefined}
      onClick={onOpen}
    />
  )
}
