import { ListChecksIcon, SquaresFourIcon } from '@phosphor-icons/react'
import { useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { ListRow, Screen } from '@/ui'

/** Modération (`design/specs/screens/moderation.md` § 2), ouverte depuis les Réglages du staff : une ligne par domaine. */
export function ModerationHomePage() {
  const t = useT()
  const navigate = useNavigate()
  const back = useBack(ROUTES.settings)
  return (
    <Screen back={t('profile.settings')} title={t('moderation.title')} onBack={back}>
      <div className="px-4 pt-2 pb-8">
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          <ListRow icon={SquaresFourIcon} label={t('nav.topics')} control="chevron" onClick={() => void navigate(ROUTES.moderationTopics)} />
          <ListRow icon={ListChecksIcon} label={t('workshop.questions')} control="chevron" onClick={() => void navigate(ROUTES.moderationQuestions)} last />
        </div>
      </div>
    </Screen>
  )
}
