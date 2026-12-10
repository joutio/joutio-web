import { useSubscription } from '@joutio/client/core'
import {
  createNotificationDeduplicator,
  noticeOf,
  notificationTarget,
  readPushedNotification,
  shouldToast,
  useReadNotification,
  type NotificationResponse,
} from '@joutio/client/notifications'
import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { endSession, selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { NotificationToast } from '../components/notification-toast'

/**
 * Toasts du flux personnel (`toast.md`) : une notification créée s'annonce par un toast touchable. La cloche suit sa
 * ressource `notification-inbox`, la boîte se relit à l'ouverture. Monté une fois pour toute l'app connectée ;
 * `userId` absent : aucun abonnement.
 */
export function useNotificationsRuntime(userId: string | undefined) {
  const open = useOpenNotification()
  const latestOpen = useRef(open)
  useEffect(() => {
    latestOpen.current = open
  })
  const dedupe = useRef(createNotificationDeduplicator())

  useSubscription(userId ? `/topic/notifications/${userId}` : undefined, readPushedNotification, (pushed) => {
    const notification = noticeOf(pushed)
    const id = `notification:${notification.notificationId}`
    if (!dedupe.current(notification.notificationId)) return
    if (!shouldToast(notification, document.visibilityState === 'visible', Date.now())) return
    toast.show({ id, content: <NotificationToast notification={notification} onOpen={() => latestOpen.current(notification)} /> })
  })
}

/** Toucher une notification : marquée lue, puis l'écran qui propose l'action s'ouvre (`notifications.md` § 2). */
export function useOpenNotification() {
  const t = useT()
  const navigate = useNavigate()
  const read = useReadNotification(useSessionStore(selectUserId))
  return (notice: NotificationResponse) => {
    if (notice.readAt === null) read.mutate({ notificationId: notice.notificationId }, { onError: () => toast.error(t('notifications.readError'), t('home.errorText')) })
    const target = notificationTarget(notice, Date.now())
    switch (target.kind) {
      case 'player':
        return void navigate(ROUTES.player(target.id))
      case 'challenges':
        return void navigate(ROUTES.challengesTab(target.tab))
      case 'room':
        return void navigate(ROUTES.room(target.id))
      case 'topic':
        return void navigate(ROUTES.myTopic(target.topicId))
      case 'question-reports':
        // Signalements de la question, poussés par-dessus la boîte : le retour revient ici (`notifications.md` § 2).
        if (!target.reportId) return void navigate(ROUTES.myTopic(target.topicId))
        return void navigate(ROUTES.reportOf(target.topicId, target.reportId), { state: { from: 'notifications' } })
      case 'suspended':
        return void endSession('suspended')
      case 'none':
        return
      case 'fallback':
        if (target.challenges) void navigate(ROUTES.challengesTab(target.challenges))
        toast.info(t(target.expired ? 'notifications.expired' : 'notifications.unavailable'))
    }
  }
}
