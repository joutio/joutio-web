import type { NotificationItem } from '@joutio/client/account'
import { useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { Toast } from '@/ui'
import { actorNameOf, NOTIFICATION_ICONS, notificationText } from '../lib/notification-presentation'

/** Toast d'une notification reçue : avatar du joueur à l'origine (ou pictogramme), même libellé que la boîte ; touchable. */
export function NotificationToast({ notification, onOpen }: { notification: NotificationItem; onOpen: () => void }) {
  const t = useT()
  const { actor } = notification
  const src = usePlayerAvatar(actor)
  const { title, body } = notificationText(notification, t)
  return (
    <Toast
      title={title}
      description={body}
      icon={NOTIFICATION_ICONS[notification.type]}
      actor={actor ? { name: actorNameOf(notification, t), src } : undefined}
      onClick={onOpen}
    />
  )
}
