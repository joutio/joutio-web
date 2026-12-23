import { useNotificationToasts, type NotificationItem } from '@joutio/client/account'
import { useCallback } from 'react'
import { useAppVisible } from '@/lib/visibility'
import { toast, useToastStore } from '@/shared/toast'
import { useOpenNotification } from '../hooks/use-open-notification'
import { NotificationToast } from './notification-toast'

/**
 * Toasts des notifications reçues (`/user/queue/notifications`, `toast.md`), onglet au premier plan et hors duel
 * (toasts suspendus). La cloche et la boîte se relisent sur le signal `NOTIFICATIONS` du fil. Monté une fois pour
 * toute l'app connectée.
 */
export function NotificationsRuntime() {
  const open = useOpenNotification()
  const immersive = useToastStore((state) => state.suppressed > 0)
  const visible = useAppVisible() && !immersive
  const announce = useCallback(
    (notification: NotificationItem) =>
      toast.show({ id: `notification:${notification.notificationId}`, content: <NotificationToast notification={notification} onOpen={() => open(notification)} /> }),
    [open],
  )
  useNotificationToasts(visible, announce)
  return null
}
