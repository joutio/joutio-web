import { staffMediaPurgeable, useModerationHomeScreen, useStaffMediaStats } from '@joutio/client/moderation'
import { BugIcon, FlagIcon, HardDrivesIcon, ImagesIcon, UsersIcon } from '@phosphor-icons/react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TabNav } from '@/features/shell'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { ListRow, Screen, useRegular } from '@/ui'

/** Modération (`design/specs/screens/moderation.md` § 2), ouverte par le Profil ou les Réglages du staff, ou par le rail, où elle est une racine sans retour : une ligne par sorte de signalement et ce qui y attend, les images stockées et la place qu'elles prennent. */
export function ModerationHomePage() {
  const t = useT()
  const navigate = useNavigate()
  const regular = useRegular()
  const fromSettings = (useLocation().state as { from?: string } | null)?.from === 'settings'
  const back = useBack(fromSettings ? ROUTES.settings : ROUTES.me)
  const waiting = useModerationHomeScreen().data
  const storage = useStaffMediaStats().data
  return (
    <Screen back={regular ? undefined : t(fromSettings ? 'profile.settings' : 'nav.profile')} title={t('moderation.title')} onBack={back} bottomNav={regular ? <TabNav active="moderation" /> : undefined}>
      <div className="px-4 pt-2 pb-8">
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          <ListRow icon={UsersIcon} label={t('search.players')} control="chevron" reports={waiting?.players} onClick={() => void navigate(ROUTES.moderationPlayers)} />
          <ListRow icon={FlagIcon} label={t('moderation.notices')} control="chevron" reports={waiting?.notices} onClick={() => void navigate(ROUTES.moderationNotices())} />
          <ListRow icon={BugIcon} label={t('moderation.bugs')} control="chevron" reports={waiting?.bugs} onClick={() => void navigate(ROUTES.moderationBugs)} />
          <ListRow icon={ImagesIcon} label={t('moderation.media')} control="chevron" reports={storage && staffMediaPurgeable(storage)} onClick={() => void navigate(ROUTES.moderationMedia)} />
          <ListRow icon={HardDrivesIcon} label={t('moderation.storage')} control="chevron" onClick={() => void navigate(ROUTES.moderationStorage)} last />
        </div>
      </div>
    </Screen>
  )
}
