import { useNotificationToasts, type NotificationItem } from '@joutio/client/account'
import { useCallback } from 'react'
import { useMatch } from 'react-router-dom'
import { useAppVisible } from '@/lib/visibility'
import { ROUTES } from '@/shared/routes'
import { toast, useToastStore } from '@/shared/toast'
import { useOpenNotification } from '../hooks/use-open-notification'
import { toastIdOf } from '../lib/notification-presentation'
import { NotificationToast } from './notification-toast'

/**
 * Toasts des notifications reçues (`/user/queue/notifications`, `toast.md`), onglet au premier plan et hors duel
 * (toasts suspendus). La cloche et la boîte se relisent sur le signal `NOTIFICATIONS` du fil. Monté une fois pour
 * toute l'app connectée. Dans Jouer, ceux qui cherchent sont déjà là : rien ne les annonce.
 */
export function NotificationsRuntime() {
  const open = useOpenNotification()
  const immersive = useToastStore((state) => state.suppressed > 0)
  const visible = useAppVisible() && !immersive
  const playing = useMatch({ path: ROUTES.quickMatch, end: false }) !== null
  const announce = useCallback(
    (notification: NotificationItem) => {
      if (playing && notification.type === 'PLAYER_SEEKING') return
      toast.show({ id: toastIdOf(notification), content: <NotificationToast notification={notification} onOpen={() => open(notification)} /> })
    },
    [open, playing],
  )
  useNotificationToasts(visible, announce)
  return null
}
