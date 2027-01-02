import { useSessionScreen } from '@joutio/client/account'
import { quickPlayLabel, useQuickMatch, useShellScreen } from '@joutio/client/home'
import { moderationWaiting, useModerationHomeScreen } from '@joutio/client/moderation'
import { GavelIcon, GearSixIcon, LightningIcon } from '@phosphor-icons/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useGuest } from '@/features/me'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { BottomNav, useRegular, type BottomNavItem } from '@/ui'
import { TABS, type TabKey } from './tabs'

/** `settings` et `moderation` n'ont d'entrée que dans le rail : sur téléphone, c'est Profil qui les ouvre. */
export type NavKey = TabKey | 'settings' | 'moderation'

type TabNavProps = { active: NavKey; onReselect?: () => void }

/** Rail du staff, et ce qui attend dans Modération ; lu pour lui seul. */
function StaffNav(props: TabNavProps) {
  const waiting = useModerationHomeScreen().data
  return <Nav {...props} staff reports={waiting && moderationWaiting(waiting)} />
}

/**
 * Navigation de l'app : la barre du bas sur téléphone, le rail en largeur « regular », avec Modération (staff) et Réglages en
 * bas, et l'éclair au milieu : il ouvre Jouer, et clignote tant que le joueur a demandé à être prévenu (`navigation.md` § BottomNav). Rien
 * n'attend un invité : ni pastille, ni bas de rail, et l'éclair lui demande un compte. Une URL par onglet : le toucher ouvre sa racine, y compris l'onglet actif depuis une page
 * poussée ; à la racine, il appelle `onReselect` (remonter en haut).
 */
export function TabNav(props: TabNavProps) {
  const staff = useSessionScreen().data?.staff ?? false
  return staff ? <StaffNav {...props} /> : <Nav {...props} />
}

function Nav({ active, onReselect, staff = false, reports }: TabNavProps & { staff?: boolean; reports?: number }) {
  const t = useT()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const regular = useRegular()
  const askAccount = useGuest()
  const { alerted, waiting } = useQuickMatch() ?? { alerted: false, waiting: 0 }
  // Pastilles des onglets Accueil (modération des sujets) et Social (défis reçus et acceptés) : ce qui y attend le joueur, servi par la coque.
  const shell = useShellScreen().data
  const badges: Partial<Record<TabKey, number>> = askAccount ? {} : { home: shell?.moderationBadge, social: shell?.challengesBadge }
  const railItems: BottomNavItem<NavKey>[] = askAccount
    ? []
    : [
        ...(staff ? [{ key: 'moderation', label: t('moderation.title'), icon: GavelIcon, reports } as const] : []),
        { key: 'settings', label: t('profile.settings'), icon: GearSixIcon },
      ]
  const paths: Record<NavKey, string> = { ...(Object.fromEntries(TABS.map(({ key, path }) => [key, path])) as Record<TabKey, string>), settings: ROUTES.settings, moderation: ROUTES.moderation }
  return (
    <BottomNav<NavKey>
      items={TABS.map((item) => ({
        key: item.key,
        label: t(item.label),
        icon: item.icon,
        badge: badges[item.key],
        reports: item.key === 'profile' && !regular ? reports : undefined,
      }))}
      railItems={railItems}
      active={!regular && (active === 'settings' || active === 'moderation') ? 'profile' : active}
      action={{
        label: t('nav.play'),
        icon: LightningIcon,
        ready: alerted,
        count: waiting,
        description: quickPlayLabel({ alerted, waiting }, t),
        onClick: () => (askAccount ? askAccount('play') : void navigate(ROUTES.quickMatch)),
      }}
      onChange={(key) => (pathname === paths[key] ? onReselect?.() : void navigate(paths[key]))}
    />
  )
}
