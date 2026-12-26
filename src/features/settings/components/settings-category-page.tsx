import {
  ArrowCounterClockwiseIcon,
  CakeIcon,
  CheckCircleIcon,
  CrownSimpleIcon,
  DatabaseIcon,
  EnvelopeSimpleIcon,
  FileTextIcon,
  GlobeHemisphereWestIcon,
  InfoIcon,
  LifebuoyIcon,
  FlagIcon,
  LightningIcon,
  PaletteIcon,
  ProhibitIcon,
  RobotIcon,
  ShieldCheckIcon,
  SpeakerHighIcon,
  TrashIcon,
  UserPlusIcon,
} from '@phosphor-icons/react'
import {
  useBlockedPlayersScreen,
  useDisableNotificationCategory,
  useEnableNotificationCategory,
  useSettingsScreen,
  useUpdateLanguage,
  type NotificationCategory,
} from '@joutio/client/account'
import { useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useAutoTrain } from '@/features/play'
import { showPremium } from '@/features/premium'
import { config } from '@/lib/config'
import { useLanguageStore, useT } from '@/lib/i18n'
import { useThemeStore } from '@/lib/theme'
import { useDeviceSettings } from '@/shared/device-settings'
import { ROUTES, type SettingsPage } from '@/shared/routes'
import { ListRow, MobileSheet, RadioGroup } from '@/ui'
import { APPEARANCE, LANGUAGES, useSettingsOrigin } from '../lib/settings-options'
import { Group, SettingsScreen } from './settings-screen'
import { toastError } from '@/shared/error'

const PAGES: readonly SettingsPage[] = ['account', 'privacy', 'notifications', 'game', 'display', 'help']
const SUPPORT = 'mailto:contact@joutio.com'

const openSite = (path: string) => () => window.open(`${config.siteUrl}${path}`, '_blank', 'noopener')

/** Une catégorie des Réglages (`reglages.md` § 1, Pages), retour « Réglages ». */
export function SettingsCategoryPage() {
  const page = useParams().page as SettingsPage | undefined
  if (!page || !PAGES.includes(page)) return <Navigate to={ROUTES.settings} replace />
  switch (page) {
    case 'account':
      return <AccountPage />
    case 'privacy':
      return <PrivacyPage />
    case 'notifications':
      return <NotificationsPage />
    case 'game':
      return <GamePage />
    case 'display':
      return <DisplayPage />
    case 'help':
      return <HelpPage />
  }
}

function AccountPage() {
  const t = useT()
  const navigate = useNavigate()
  const from = useSettingsOrigin()
  const language = useLanguageStore((state) => state.language)
  const settings = useSettingsScreen().data
  const birthDate = settings?.birthDate ? new Date(`${settings.birthDate}T12:00:00`).toLocaleDateString(language, { day: '2-digit', month: '2-digit', year: 'numeric' }) : t('account.birthDateEmpty')
  return (
    <SettingsScreen title={t('settings.account')}>
      <Group title={t('account.connection')}>
        <ListRow icon={EnvelopeSimpleIcon} label={t('account.email')} value={settings?.email} control="value" last />
      </Group>
      <Group footer={t('account.birthDateFooter')}>
        <ListRow icon={CakeIcon} label={t('account.birthDate')} value={birthDate} control="chevron" onClick={() => void navigate(ROUTES.birthDate)} last />
      </Group>
      <Group>
        <ListRow icon={CrownSimpleIcon} label="Premium" value={t(settings?.premium ? 'settings.premiumActive' : 'settings.premiumSoon')} control="chevron" onClick={() => showPremium()} last />
      </Group>
      <Group>
        <ListRow icon={TrashIcon} label={t('settings.deleteAccount')} control="none" destructive onClick={() => void navigate(ROUTES.deleteAccount, { state: { from } })} last />
      </Group>
    </SettingsScreen>
  )
}

function PrivacyPage() {
  const t = useT()
  const navigate = useNavigate()
  const from = useSettingsOrigin()
  const blocked = useBlockedPlayersScreen().data?.pages[0]?.players.totalElements ?? 0
  return (
    <SettingsScreen title={t('settings.privacyCategory')}>
      <Group title={t('privacy.players')}>
        <ListRow
          icon={ProhibitIcon}
          label={t('privacy.blocked')}
          value={blocked > 0 ? String(blocked) : undefined}
          control="chevron"
          onClick={() => void navigate(ROUTES.blockedPlayers, { state: { from } })}
          last
        />
      </Group>
      <Group title={t('privacy.data')}>
        <ListRow icon={ShieldCheckIcon} label={t('privacy.policy')} control="chevron" onClick={openSite('/privacy')} />
        <ListRow icon={DatabaseIcon} label={t('privacy.myData')} sub={t('privacy.myDataSub')} control="chevron" onClick={openSite('/data-deletion')} last />
      </Group>
    </SettingsScreen>
  )
}

function NotificationsPage() {
  const t = useT()
  const disabled = useSettingsScreen().data?.disabledNotificationCategories ?? []
  const enable = useEnableNotificationCategory()
  const disable = useDisableNotificationCategory()
  // Préférences serveur, activées par défaut (`reglages.md` § 5), communes à tous les appareils.
  const enabled = (category: NotificationCategory) => !disabled.includes(category)
  const sending = (category: NotificationCategory) => [enable, disable].some((action) => action.isPending && action.variables?.path.category === category)
  const busy = enable.isPending || disable.isPending
  const toggle = (category: NotificationCategory) => (on: boolean) =>
    (on ? enable : disable).mutate({ path: { category } }, { onError: (error) => toastError(error, t('settings.preferenceError')) })

  return (
    <SettingsScreen title={t('home.notifications')}>
      <Group title={t('notifications.when')}>
        <ListRow icon={LightningIcon} label={t('settings.notifyChallenges')} sub={t('notifications.challengesSub')} control="toggle" loading={sending('ROOM')} disabled={busy} on={enabled('ROOM')} onToggle={toggle('ROOM')} />
        <ListRow icon={ArrowCounterClockwiseIcon} label={t('settings.notifyRematches')} sub={t('notifications.rematchesSub')} control="toggle" loading={sending('REMATCH')} disabled={busy} on={enabled('REMATCH')} onToggle={toggle('REMATCH')} />
        <ListRow icon={UserPlusIcon} label={t('settings.notifyFollowers')} sub={t('notifications.followersSub')} control="toggle" loading={sending('FOLLOW')} disabled={busy} on={enabled('FOLLOW')} onToggle={toggle('FOLLOW')} />
        <ListRow icon={FlagIcon} label={t('settings.notifyReports')} sub={t('notifications.reportsSub')} control="toggle" loading={sending('QUESTION')} disabled={busy} on={enabled('QUESTION')} onToggle={toggle('QUESTION')} last />
      </Group>
    </SettingsScreen>
  )
}

function GamePage() {
  const t = useT()
  const device = useDeviceSettings()
  const autoTrain = useAutoTrain()

  return (
    <SettingsScreen title={t('settings.game')}>
      <Group title={t('settings.duel')}>
        <ListRow icon={SpeakerHighIcon} label={t('settings.sound')} control="toggle" on={device.sound} onToggle={(on) => device.set('sound', on)} />
        <ListRow icon={CheckCircleIcon} label={t('settings.answerDetails')} sub={t('settings.answerDetailsSub')} control="toggle" on={device.answerDetails} onToggle={(on) => device.set('answerDetails', on)} last />
      </Group>
      <Group title={t('game.matchmaking')}>
        <ListRow icon={RobotIcon} label={t('settings.autoTrain')} sub={t('settings.autoTrainSub')} control="toggle" loading={autoTrain.pending} on={autoTrain.enabled} onToggle={autoTrain.set} last />
      </Group>
    </SettingsScreen>
  )
}

function DisplayPage() {
  const t = useT()
  const language = useSettingsScreen().data?.language
  const theme = useThemeStore()
  const saveLanguage = useUpdateLanguage()
  const [sheet, setSheet] = useState<'language' | 'appearance'>()
  return (
    <SettingsScreen
      title={t('settings.display')}
      overlay={
        <>
          <MobileSheet open={sheet === 'language'} onClose={() => setSheet(undefined)} title={t('settings.language')}>
            <RadioGroup label={t('settings.language')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
              {LANGUAGES.map((option, index) => (
                <ListRow
                  key={option.value}
                  label={option.label}
                  control="radio"
                  on={language === option.value}
                  loading={saveLanguage.isPending && saveLanguage.variables?.body.language === option.value}
                  disabled={saveLanguage.isPending}
                  onToggle={() => {
                    if (option.value === language) return setSheet(undefined)
                    saveLanguage.mutate(
                      { body: { language: option.value } },
                      { onSuccess: () => setSheet(undefined), onError: (error) => toastError(error, t('settings.saveError')) },
                    )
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
      <Group>
        <ListRow icon={GlobeHemisphereWestIcon} label={t('settings.language')} value={LANGUAGES.find((option) => option.value === language)?.label} control="chevron" onClick={() => setSheet('language')} />
        <ListRow
          icon={PaletteIcon}
          label={t('settings.appearance')}
          value={t(APPEARANCE.find((option) => option.value === theme.preference)?.label ?? 'settings.system')}
          control="chevron"
          onClick={() => setSheet('appearance')}
          last
        />
      </Group>
    </SettingsScreen>
  )
}

function HelpPage() {
  const t = useT()
  return (
    <SettingsScreen title={t('settings.help')}>
      <Group>
        <ListRow icon={LifebuoyIcon} label={t('help.support')} control="chevron" onClick={() => window.open(SUPPORT, '_self')} />
        <ListRow icon={FileTextIcon} label={t('settings.terms')} control="chevron" onClick={openSite('/terms')} />
        <ListRow icon={ShieldCheckIcon} label={t('privacy.policy')} control="chevron" onClick={openSite('/privacy')} last />
      </Group>
      <Group>
        <ListRow icon={InfoIcon} label={t('help.version')} value={config.version} control="value" last />
      </Group>
    </SettingsScreen>
  )
}
