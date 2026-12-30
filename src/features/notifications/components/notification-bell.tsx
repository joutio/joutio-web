import { useShellScreen } from '@joutio/client/home'
import { BellIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { BarButton } from '@/ui'

/** Cloche des barres d'onglets : badge des non-lues (coque), ouvre la boîte de réception. */
export function NotificationBell() {
  const t = useT()
  const navigate = useNavigate()
  const unread = useShellScreen().data?.unreadNotifications ?? 0
  return <BarButton icon={BellIcon} label={t('home.notifications')} badge={unread || undefined} onClick={() => void navigate(ROUTES.notifications)} />
}
