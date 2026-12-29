import {
  BellIcon,
  CrownSimpleIcon,
  GameControllerIcon,
  GavelIcon,
  LifebuoyIcon,
  PaletteIcon,
  ShieldCheckIcon,
  SignOutIcon,
  UserCircleIcon,
} from '@phosphor-icons/react'
import { useSessionScreen } from '@joutio/client/account'
import { useModerationHomeScreen } from '@joutio/client/moderation'
import { useNavigate } from 'react-router-dom'
import { showPremium } from '@/features/premium'
import { useT } from '@/lib/i18n'
import { showDialog } from '@/shared/dialog'
import { ROUTES, type SettingsPage as Category } from '@/shared/routes'
import { useLogout } from '@/shared/use-logout'
import { ListRow, Notice } from '@/ui'
import { useSettingsOrigin } from '../lib/settings-options'
import { Group, SettingsScreen } from './settings-screen'

/** Pour le staff : l'entrée de Modération, et tout ce qui y attend. */
function ModerationRow() {
  const t = useT()
  const navigate = useNavigate()
  const waiting = useModerationHomeScreen().data
  return <ListRow icon={GavelIcon} label={t('moderation.title')} control="chevron" reports={waiting && waiting.players + waiting.notices} onClick={() => void navigate(ROUTES.moderation)} last />
}

/**
 * Réglages (`design/specs/screens/reglages.md` § 1, refonte du 2026-11-13) : racine de catégories, ouverte par la roue
 * dentée du Profil ou de l'Accueil. Carte Premium, catégories (une page chacune), Modération (staff), Aide,
 * puis Se déconnecter. Les champs publics du profil sont dans Éditer le profil.
 */
export function SettingsPage() {
  const t = useT()
  const navigate = useNavigate()
  const from = useSettingsOrigin()
  const logout = useLogout()
  const session = useSessionScreen().data
  const premium = session?.premium != null
  const open = (page: Category) => () => void navigate(ROUTES.settingsPage(page), { state: { from } })

  const confirmLogout = () =>
    showDialog({
      icon: SignOutIcon,
      title: t('settings.logoutTitle'),
      message: t('settings.logoutText'),
      actions: [
        { label: t('settings.logout'), variant: 'tinted', tone: 'destructive', onClick: () => logout.mutateAsync() },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })

  return (
    <SettingsScreen title={t('profile.settings')} root>
      <Notice
        tone={premium ? 'success' : 'live'}
        icon={CrownSimpleIcon}
        title={t(premium ? 'settings.premiumCardActive' : 'settings.premiumCard')}
        message={t(premium ? 'settings.premiumCardActiveText' : 'settings.premiumCardText')}
        action={{ label: t(premium ? 'settings.premiumManage' : 'settings.premiumDiscover'), onClick: () => showPremium() }}
      />
      <Group>
        <ListRow icon={UserCircleIcon} label={t('settings.account')} control="chevron" onClick={open('account')} />
        <ListRow icon={ShieldCheckIcon} label={t('settings.privacyCategory')} control="chevron" onClick={open('privacy')} />
        <ListRow icon={BellIcon} label={t('home.notifications')} control="chevron" onClick={open('notifications')} />
        <ListRow icon={GameControllerIcon} label={t('settings.game')} control="chevron" onClick={open('game')} />
        <ListRow icon={PaletteIcon} label={t('settings.display')} control="chevron" onClick={open('display')} last />
      </Group>
      {session?.staff && (
        <Group>
          <ModerationRow />
        </Group>
      )}
      <Group>
        <ListRow icon={LifebuoyIcon} label={t('settings.help')} control="chevron" onClick={open('help')} last />
      </Group>
      <Group>
        <ListRow icon={SignOutIcon} label={t('settings.logout')} control="none" destructive onClick={confirmLogout} last />
      </Group>
    </SettingsScreen>
  )
}
