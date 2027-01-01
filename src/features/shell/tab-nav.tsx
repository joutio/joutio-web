import { useSessionScreen } from '@joutio/client/account'
import { useShellScreen } from '@joutio/client/home'
import { moderationWaiting, useModerationHomeScreen } from '@joutio/client/moderation'
import { GavelIcon, GearSixIcon, LightningIcon } from '@phosphor-icons/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { PlayerSeekerCard, useMyQuickMatch } from '@/features/quick-match'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { BottomNav, ReadyPeek, useReadyPeek, useRegular, type BottomNavItem } from '@/ui'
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
 * bas, et l'éclair au milieu : il ouvre Jouer, et un appui long rend partant ou non en montrant sa carte (`navigation.md` § BottomNav). Une URL par onglet : le toucher ouvre sa racine, y compris l'onglet actif depuis une page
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
  const mine = useMyQuickMatch()
  const { hold, peek } = useReadyPeek({ ready: mine.ready, onToggle: mine.setReady })
  const waiting = t(mine.waiting === 1 ? 'nav.playWaitingOne' : 'nav.playWaitingMany', { count: mine.waiting })
  const readiness = mine.topic ? t('nav.playReadyOn', { topic: mine.topic.name }) : t('nav.playReadyRandom')
  // Pastilles des onglets Accueil (modération des sujets) et Social (défis reçus et acceptés) : ce qui y attend le joueur, servi par la coque.
  const shell = useShellScreen().data
  const badges: Partial<Record<TabKey, number>> = { home: shell?.moderationBadge, social: shell?.challengesBadge }
  const railItems: BottomNavItem<NavKey>[] = [
    ...(staff ? [{ key: 'moderation', label: t('moderation.title'), icon: GavelIcon, reports } as const] : []),
    { key: 'settings', label: t('profile.settings'), icon: GearSixIcon },
  ]
  const paths: Record<NavKey, string> = { ...(Object.fromEntries(TABS.map(({ key, path }) => [key, path])) as Record<TabKey, string>), settings: ROUTES.settings, moderation: ROUTES.moderation }
  return (
    <>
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
          ready: mine.ready,
          count: mine.waiting,
          description: mine.ready ? readiness : mine.waiting > 0 ? waiting : t('nav.play'),
          onClick: () => void navigate(ROUTES.quickMatch),
          ...(mine.card && hold),
        }}
        onChange={(key) => (pathname === paths[key] ? onReselect?.() : void navigate(paths[key]))}
      />
      {mine.card && (
        <ReadyPeek {...peek} ready={mine.ready}>
          <PlayerSeekerCard seeker={mine.card} topic={mine.topic} />
        </ReadyPeek>
      )}
    </>
  )
}
