import { opensScreen, useDeleteNotification, type NotificationItem as Notification } from '@joutio/client/account'
import { useLanguageStore, useT } from '@/lib/i18n'
import { readServerNow } from '@/lib/realtime'
import { usePlayerAvatar } from '@/shared/avatar'
import { useDuration } from '@/shared/duration'
import { toast } from '@/shared/toast'
import { NotificationRow } from '@/ui'
import { useOpenNotification } from '../hooks/use-open-notification'
import { awaitingAnswer } from '../lib/inbox'
import { NOTIFICATION_ICONS, notificationTitleKey } from '../lib/notification-presentation'

/** Délai écoulé : « à l'instant », « il y a 12 min », « il y a 3 h », « il y a 2 j », puis la date. */
function useRelativeTime() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  return (iso: string, now: number) => {
    const minutes = Math.floor((now - Date.parse(iso)) / 60_000)
    if (minutes < 1) return t('notifications.justNow')
    if (minutes < 60) return t('presence.minutes', { count: minutes })
    const hours = Math.floor(minutes / 60)
    if (hours < 24) return t('presence.hours', { count: hours })
    const days = Math.floor(hours / 24)
    if (days < 7) return t('presence.days', { count: days })
    return new Date(iso).toLocaleDateString(language, { day: 'numeric', month: 'short' })
  }
}

/**
 * Une notification (`NotificationItem` du BFF) : joueur à l'origine ou pictogramme, titre et contexte (sujet, échéance
 * d'un défi reçu). Toucher marque comme lue puis ouvre l'écran de l'action ; balayer supprime. Un signalement reste
 * anonyme : le BFF n'en donne jamais l'auteur.
 */
export function NotificationItem({ notification, last }: { notification: Notification; last: boolean }) {
  const t = useT()
  const open = useOpenNotification()
  const remove = useDeleteNotification()
  const relative = useRelativeTime()
  const duration = useDuration()
  const { actor, topic } = notification
  const src = usePlayerAvatar(actor)
  const name = actor?.pseudonym ?? t('notifications.somePlayer')
  const now = readServerNow()
  const when =
    awaitingAnswer(notification, now) && notification.expiresAt
      ? t('challenges.expiresIn', { duration: duration(Date.parse(notification.expiresAt) - now) })
      : relative(notification.createdAt, now)

  return (
    <NotificationRow
      title={t(notificationTitleKey(notification), { name })}
      sub={topic ? t('common.dotPair', { a: topic.name, b: when }) : when}
      icon={actor ? undefined : NOTIFICATION_ICONS[notification.type]}
      player={actor ? { name, src } : undefined}
      unread={!notification.read}
      chevron={opensScreen(notification.type)}
      onClick={() => open(notification)}
      deleting={remove.isPending && remove.variables?.path.notificationId === notification.notificationId}
      onDelete={() =>
        remove.mutate(
          { path: { notificationId: notification.notificationId } },
          { onError: () => toast.error(t('notifications.deleteError'), t('home.errorText')) },
        )
      }
      last={last}
    />
  )
}
