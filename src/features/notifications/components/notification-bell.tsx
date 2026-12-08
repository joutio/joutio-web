import { useUnreadCount } from '@joutio/client/notifications'
import { BellIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { selectUserId, useSessionStore } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { IconButton } from '@/ui'


/** Cloche des barres d'onglets : badge des non-lues, ouvre la boîte de réception. `media` : sur l'image du Profil. */
export function NotificationBell({ media = false }: { media?: boolean }) {
  const t = useT()
  const navigate = useNavigate()
  const unread = useUnreadCount(useSessionStore(selectUserId)).data?.unread ?? 0
  return (
    <IconButton
      icon={BellIcon}
      label={t('home.notifications')}
      {...(media ? { media: true } : { variant: 'plain' as const, tone: 'neutral' as const })}
      badge={unread || undefined}
      onClick={() => void navigate(ROUTES.notifications)}
    />
  )
}
