import { FlagIcon, UsersIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { ListRow, Screen } from '@/ui'

/** Modération (`design/specs/screens/moderation.md` § 2), ouverte depuis les Réglages du staff : une ligne par sorte de signalement. */
export function ModerationHomePage() {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack(ROUTES.settings)
  return (
    <Screen back={t('profile.settings')} title={t('moderation.title')} onBack={back}>
      <div className="px-4 pt-2 pb-8">
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          <ListRow icon={UsersIcon} label={t('search.players')} control="chevron" onClick={() => void navigate(ROUTES.moderationPlayers)} />
          <ListRow icon={FlagIcon} label={t('moderation.notices')} control="chevron" onClick={() => void navigate(ROUTES.moderationNotices())} last />
        </div>
      </div>
    </Screen>
  )
}
