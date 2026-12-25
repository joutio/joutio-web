import { useDeleteAllNotifications, useNotificationsScreen, useReadAllNotifications, type NotificationItem as Notification } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import { BellIcon, ChecksIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { TabNav } from '@/features/shell'
import { useT, type MessageKey } from '@/lib/i18n'
import { readServerNow } from '@/lib/realtime'
import { showDialog } from '@/shared/dialog'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { Button, EmptyState, FeedFooter, IconButton, MobileTopBar, Screen, SectionHeader, Skeleton } from '@/ui'
import { toast } from '@/shared/toast'
import { awaitingAnswer, dayOf, type NotificationDay } from '../lib/inbox'
import { NotificationItem } from './notification-item'

const DAY_LABELS: Record<NotificationDay, MessageKey> = { today: 'notifications.today', week: 'notifications.week', older: 'notifications.older' }

function Loading() {
  const t = useT()
  return (
    <div className="grid gap-2 px-4 pt-1 pb-6" aria-label={t('common.loading')}>
      {[0, 1, 2, 3, 4].map((index) => (
        <Skeleton key={index} shape="row" className="h-16" />
      ))}
    </div>
  )
}

/**
 * Sections consécutives sur les éléments chargés (l'ordre du fil fait foi, une page prolonge le dernier groupe). Dans
 * une section, les défis reçus encore à jouer remontent en tête : eux seuls attendent une réponse.
 */
function groupByDay(items: readonly Notification[]) {
  const now = readServerNow()
  const today = new Date(now)
  const groups: { day: NotificationDay; items: Notification[] }[] = []
  for (const item of items) {
    const day = dayOf(item.createdAt, today)
    const last = groups[groups.length - 1]
    if (last?.day === day) last.items.push(item)
    else groups.push({ day, items: [item] })
  }
  const waiting = (item: Notification) => awaitingAnswer(item, now)
  return groups.map((group) => ({ ...group, items: [...group.items.filter(waiting), ...group.items.filter((item) => !waiting(item))] }))
}

/**
 * Notifications (`design/specs/screens/notifications.md`, lab `/screens/notifications?view=compact`) : écran poussé par
 * la cloche, onglet Accueil actif. Tout marquer comme lu, Tout supprimer (confirmé), sections Aujourd'hui / Cette
 * semaine / Plus ancien, 10 par page. Toucher ouvre l'écran de l'action ; balayer supprime. Tenu à jour par le flux
 * personnel (signal `NOTIFICATIONS`).
 */
export function NotificationsPage() {
  const t = useT()
  const navigate = useNavigate()
  const inbox = useNotificationsScreen()
  const readAll = useReadAllNotifications()
  const removeAll = useDeleteAllNotifications()
  const items = contentOfPages(inbox.data?.pages, (page) => page.notifications)
  const failed = inbox.isError
  const anyUnread = (inbox.data?.pages[0]?.unread ?? 0) > 0
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.home, { replace: true }))

  const confirmClear = () =>
    showDialog({
      tone: 'danger',
      icon: TrashIcon,
      title: t('notifications.clearTitle'),
      message: t('notifications.clearText'),
      actions: [
        { label: t('notifications.clear'), variant: 'filled', tone: 'destructive', onClick: () => void removeAll.mutateAsync(undefined).then(undefined, () => void toast.error(t('notifications.deleteAllError'), t('home.errorText'))) },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <Screen
      header={
        <MobileTopBar
          variant="inline"
          back={t('nav.home')}
          title={t('home.notifications')}
          onBack={back}
          right={
            <>
              <IconButton icon={ChecksIcon} label={t('notifications.readAll')} variant="plain" tone="accent" disabled={!anyUnread || removeAll.isPending} loading={readAll.isPending} onClick={() => readAll.mutate(undefined, { onError: () => toast.error(t('notifications.readAllError'), t('home.errorText')) })} />
              <IconButton icon={TrashIcon} label={t('notifications.clear')} variant="plain" tone="destructive" disabled={inbox.isPending || failed || items.length === 0 || readAll.isPending} loading={removeAll.isPending} onClick={confirmClear} />
            </>
          }
        />
      }
      bottomNav={<TabNav active="home" />}
    >
      {inbox.isPending && <Loading />}
      {failed && (
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('notifications.errorTitle')}
          description={t('home.errorText')}
          action={
            <Button loading={inbox.isRefetching} onClick={() => void inbox.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )}
      {inbox.isSuccess && items.length === 0 && <EmptyState className="pt-16" icon={BellIcon} title={t('notifications.emptyTitle')} description={t('notifications.emptyText')} />}
      {!failed && items.length > 0 && (
        <div className="grid gap-6 px-4 pt-1 pb-8">
          {groupByDay(items).map(({ day, items: group }) => (
            <section key={day} className="grid gap-3">
              <SectionHeader title={t(DAY_LABELS[day])} />
              <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
                {group.map((notification, index) => (
                  <NotificationItem key={notification.notificationId} notification={notification} last={index === group.length - 1} />
                ))}
              </div>
            </section>
          ))}
          <FeedFooter {...feedFooterProps(inbox)} endLabel={t('notifications.end')} />
        </div>
      )}
    </Screen>
  )
}
