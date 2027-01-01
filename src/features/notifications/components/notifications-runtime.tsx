import { useNotificationToasts, type NotificationItem } from '@joutio/client/account'
import { useJoutio } from '@joutio/client/core'
import { useCallback, useEffect } from 'react'
import { callBack } from '@/lib/attention'
import { useT } from '@/lib/i18n'
import { useAppVisible } from '@/lib/visibility'
import { toast, useToastStore } from '@/shared/toast'
import { useOpenNotification } from '../hooks/use-open-notification'
import { NotificationToast } from './notification-toast'

/**
 * Toasts des notifications reçues (`/user/queue/notifications`, `toast.md`), onglet au premier plan et hors duel
 * (toasts suspendus). La cloche et la boîte se relisent sur le signal `NOTIFICATIONS` du fil. Monté une fois pour
 * toute l'app connectée. Onglet caché, un adversaire qui attend le joueur partant le rappelle par le navigateur.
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
  useCallBack(open)
  return null
}

/** La partie rapide du joueur parti sur un autre onglet : un adversaire l'attend, le navigateur le lui dit. */
function useCallBack(open: (notification: NotificationItem) => void) {
  const t = useT()
  const { realtime } = useJoutio()
  useEffect(
    () =>
      realtime.listen('notifications', (notification) => {
        if (!document.hidden || notification.type !== 'OPPONENT_WAITING') return
        const name = notification.actor?.pseudonym ?? t('notifications.somePlayer')
        callBack({ id: notification.notificationId, text: t('notifications.opponentWaiting', { name }), onOpen: () => open(notification) })
      }),
    [open, realtime, t],
  )
}
