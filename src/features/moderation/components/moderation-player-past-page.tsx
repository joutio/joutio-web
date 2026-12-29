import { premiumRow, suspensionRow, useStaffPlayerScreen, type StaffPlayerScreen } from '@joutio/client/moderation'
import { CrownSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES, type PlayerPast } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, EmptyState, ListRow, Screen, Skeleton } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

/** Donner ou retirer Premium (`moderation.md` § 5), sur le web seulement : l'app mobile n'en propose rien, à cause des stores. */
function PremiumDecision({ file }: { file: StaffPlayerScreen }) {
  const t = useT()
  const navigate = useNavigate()
  const { userId } = file.account
  return (
    <div className={CARD}>
      {file.actions.includes('REVOKE_PREMIUM') ? (
        <ListRow icon={CrownSimpleIcon} label={t('moderation.revokePremium')} destructive onClick={() => void navigate(ROUTES.moderationPremiumRevocation(userId))} last />
      ) : (
        <ListRow icon={CrownSimpleIcon} label={t('moderation.grantPremium')} onClick={() => void navigate(ROUTES.moderationPremiumGrant(userId))} last />
      )}
    </div>
  )
}

/** Le passé d'un joueur (`moderation.md` § 4) : ses suspensions, ou ses droits Premium et ce que le staff peut y changer. */
export function ModerationPlayerPastPage({ past }: { past: PlayerPast }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { userId = '' } = useParams()
  const back = useBack(ROUTES.moderationPlayer(userId))
  const { data, isError, error, isRefetching, refetch } = useStaffPlayerScreen(userId)
  const rows = !data ? [] : past === 'suspensions' ? data.suspensions.map((item) => suspensionRow(item, t, language)) : data.premiums.map((item) => premiumRow(item, t, language))

  const actionable = past === 'premium' && data !== undefined && (data.actions.includes('GRANT_PREMIUM') || data.actions.includes('REVOKE_PREMIUM'))

  // Rien à lire ni à faire (adresse ouverte à la main) : le dossier n'y mène pas.
  if (data && rows.length === 0 && !actionable) return <Navigate to={ROUTES.moderationPlayer(userId)} replace />
  const content = () => {
    if (!data)
      return isError ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.fileError')}
          description={errorText(error)}
          action={
            <Button loading={isRefetching} onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="px-4 pt-2" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
        </div>
      )
    const decision = actionable && <PremiumDecision file={data} />
    if (rows.length === 0)
      return (
        <>
          <div className="px-4 pt-2">{decision}</div>
          <EmptyState className="flex-1" icon={CrownSimpleIcon} title={t('moderation.noPremium')} />
        </>
      )
    return (
      <div className="grid gap-4 px-4 pt-2 pb-8">
        {decision}
        <div className={CARD}>
          {rows.map((row, index) => (
            <ListRow key={row.id} label={row.label} sub={row.sub} control="none" last={index === rows.length - 1} />
          ))}
        </div>
      </div>
    )
  }
  return (
    <Screen back={t('moderation.file')} title={t(past === 'suspensions' ? 'moderation.suspensions' : 'premium.title')} subtitle={data?.profile?.player.pseudonym} onBack={back}>
      {content()}
    </Screen>
  )
}
