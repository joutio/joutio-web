import { premiumRow, suspensionRow, useStaffPlayerScreen } from '@joutio/client/moderation'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { Navigate, useParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES, type PlayerPast } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, EmptyState, ListRow, Screen, Skeleton } from '@/ui'

/** Le passé d'un joueur (`moderation.md` § 4) : ses suspensions ou ses droits Premium. */
export function ModerationPlayerPastPage({ past }: { past: PlayerPast }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { userId = '' } = useParams()
  const back = useBack(ROUTES.moderationPlayer(userId))
  const { data, isError, error, isRefetching, refetch } = useStaffPlayerScreen(userId)
  const rows = !data ? [] : past === 'suspensions' ? data.suspensions.map((item) => suspensionRow(item, t, language)) : data.premiums.map((item) => premiumRow(item, t, language))

  // Rien à lire (adresse ouverte à la main) : le dossier n'y mène pas.
  if (data && rows.length === 0) return <Navigate to={ROUTES.moderationPlayer(userId)} replace />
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
    return (
      <div className="px-4 pt-2 pb-8">
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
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
