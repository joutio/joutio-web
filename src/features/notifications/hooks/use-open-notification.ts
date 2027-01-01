import { notificationTarget, useReadNotification, type NotificationLink } from '@joutio/client/account'
import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { readServerNow } from '@/lib/realtime'
import { endSession } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { toastError } from '@/shared/error'

/**
 * Toucher une notification (boîte ou toast) : marquée lue, puis l'écran qui propose l'action s'ouvre
 * (`notifications.md` § 2). Un contenu disparu s'affiche dans l'écran visé, jamais par une lecture préalable.
 */
export function useOpenNotification() {
  const t = useT()
  const navigate = useNavigate()
  const { mutate: markRead } = useReadNotification()
  return useCallback(
    (notice: NotificationLink) => {
      if (!notice.read) markRead({ path: { notificationId: notice.notificationId } }, { onError: (error) => toastError(error, t('notifications.readError')) })
      const target = notificationTarget(notice, readServerNow())
      switch (target.kind) {
        case 'player':
          return void navigate(ROUTES.player(target.id))
        case 'social':
          return void navigate(ROUTES.socialSection(target.section))
        case 'room':
          return void navigate(ROUTES.room(target.id))
        case 'quick-match':
          return void navigate(ROUTES.quickMatch)
        case 'chat':
          return void navigate(ROUTES.resultChat(target.gameId), { state: { from: 'notifications' } })
        case 'topic':
          return void navigate(ROUTES.myTopic(target.topicId))
        case 'question-report':
          // Signalements de la question, poussés par-dessus la boîte : le retour revient ici (`notifications.md` § 2).
          return void navigate(ROUTES.questionReport(target.reportId), { state: { from: 'notifications' } })
        case 'player-report':
          return void navigate(ROUTES.moderationPlayerReport(target.reportId), { state: { from: 'notifications' } })
        case 'content-notice':
          return void navigate(ROUTES.moderationNotice(target.noticeId), { state: { from: 'notifications' } })
        case 'suspended':
          return void endSession('suspended')
        case 'none':
          return
        case 'fallback':
          if (target.social) void navigate(ROUTES.socialSection(target.social))
          toast.info(t(target.expired ? 'notifications.expired' : 'notifications.unavailable'))
      }
    },
    [markRead, navigate, t],
  )
}
