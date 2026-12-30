import {
  BellIcon,
  CrownSimpleIcon,
  GameControllerIcon,
  GavelIcon,
  GlobeHemisphereWestIcon,
  LifebuoyIcon,
  PaletteIcon,
  ShieldCheckIcon,
  SignOutIcon,
  UserCircleIcon,
} from '@phosphor-icons/react'
import { useSessionScreen, useUpdateLanguage } from '@joutio/client/account'
import { moderationWaiting, useModerationHomeScreen } from '@joutio/client/moderation'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { showPremium } from '@/features/premium'
import { useT } from '@/lib/i18n'
import { useThemeStore } from '@/lib/theme'
import { usePlayerAvatar } from '@/shared/avatar'
import { showDialog } from '@/shared/dialog'
import { toastError } from '@/shared/error'
import { ROUTES, type SettingsPage as Category } from '@/shared/routes'
import { useLogout } from '@/shared/use-logout'
import { ListRow, MobileSheet, Notice, PlayerRow, RadioGroup } from '@/ui'
import { APPEARANCE, LANGUAGES } from '../lib/settings-options'
import { Group, SettingsScreen } from './settings-screen'

/** Pour le staff : l'entrée de Modération, et tout ce qui y attend. */
function ModerationRow() {
  const t = useT()
  const navigate = useNavigate()
  const waiting = useModerationHomeScreen().data
  return <ListRow icon={GavelIcon} label={t('moderation.title')} control="chevron" reports={waiting && moderationWaiting(waiting)} onClick={() => void navigate(ROUTES.moderation, { state: { from: 'settings' } })} last />
}

/**
 * Réglages (`design/specs/screens/reglages.md` § 1) : ouverts par la roue dentée du Profil, ou par le rail. Le joueur, qui ouvre
 * Éditer le profil ; Premium à découvrir s'il ne l'a pas ; les catégories, une page chacune ; langue et apparence ; Modération
 * (staff), Aide, puis Se déconnecter.
 */
export function SettingsPage() {
  const t = useT()
  const navigate = useNavigate()
  const logout = useLogout()
  const session = useSessionScreen().data
  const player = session?.player
  const src = usePlayerAvatar(player)
  const theme = useThemeStore()
  const saveLanguage = useUpdateLanguage()
  const [sheet, setSheet] = useState<'language' | 'appearance'>()
  const open = (page: Category) => () => void navigate(ROUTES.settingsPage(page))

  const appearance = APPEARANCE.find(({ value }) => value === theme.preference)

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
    <SettingsScreen
      title={t('profile.settings')}
      root
      overlay={
        <>
          <MobileSheet open={sheet === 'language'} onClose={() => setSheet(undefined)} title={t('settings.language')}>
            <RadioGroup label={t('settings.language')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
              {LANGUAGES.map((option, index) => (
                <ListRow
                  key={option.value}
                  label={option.label}
                  control="radio"
                  on={session?.language === option.value}
                  loading={saveLanguage.isPending && saveLanguage.variables?.body.language === option.value}
                  disabled={saveLanguage.isPending}
                  onToggle={() => {
                    if (option.value === session?.language) return setSheet(undefined)
                    saveLanguage.mutate({ body: { language: option.value } }, { onSuccess: () => setSheet(undefined), onError: (error) => toastError(error, t('settings.saveError')) })
                  }}
                  last={index === LANGUAGES.length - 1}
                />
              ))}
            </RadioGroup>
          </MobileSheet>
          <MobileSheet open={sheet === 'appearance'} onClose={() => setSheet(undefined)} title={t('settings.appearance')}>
            <RadioGroup label={t('settings.appearance')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
              {APPEARANCE.map((option, index) => (
                <ListRow
                  key={option.value}
                  label={t(option.label)}
                  control="radio"
                  on={theme.preference === option.value}
                  onToggle={() => {
                    theme.setPreference(option.value)
                    setSheet(undefined)
                  }}
                  last={index === APPEARANCE.length - 1}
                />
              ))}
            </RadioGroup>
          </MobileSheet>
        </>
      }
    >
      {player && (
        <Group>
          <PlayerRow name={player.pseudonym} src={src} premium={player.premium} sub={t('settings.editProfile')} chevron onClick={() => void navigate(ROUTES.editProfile, { state: { from: 'settings' } })} last />
        </Group>
      )}
      {/* Abonné, Premium se gère dans Compte : l'encart ne sert qu'à le faire découvrir. */}
      {session && !session.premium && (
        <Notice tone="live" icon={CrownSimpleIcon} title={t('settings.premiumCard')} message={t('settings.premiumCardText')} action={{ label: t('settings.premiumDiscover'), onClick: () => showPremium() }} />
      )}
      <Group>
        <ListRow icon={UserCircleIcon} label={t('settings.account')} control="chevron" onClick={open('account')} />
        <ListRow icon={ShieldCheckIcon} label={t('settings.privacyCategory')} control="chevron" onClick={open('privacy')} />
        <ListRow icon={BellIcon} label={t('home.notifications')} control="chevron" onClick={open('notifications')} />
        <ListRow icon={GameControllerIcon} label={t('settings.game')} control="chevron" onClick={open('game')} last />
      </Group>
      <Group>
        <ListRow icon={GlobeHemisphereWestIcon} label={t('settings.language')} value={LANGUAGES.find(({ value }) => value === session?.language)?.label} control="chevron" onClick={() => setSheet('language')} />
        <ListRow icon={PaletteIcon} label={t('settings.appearance')} value={appearance && t(appearance.label)} control="chevron" onClick={() => setSheet('appearance')} last />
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
