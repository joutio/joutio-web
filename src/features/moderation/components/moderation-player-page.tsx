import {
  playerReasonCountLabel,
  staffDate,
  staffPlayerName,
  staffUntil,
  suspensionReason,
  useDeletePlayer,
  useStaffPlayerScreen,
  type StaffPlayerScreen,
} from '@joutio/client/moderation'
import { ArrowCounterClockwiseIcon, CalendarBlankIcon, CheckCircleIcon, ChecksIcon, CrownSimpleIcon, ProhibitIcon, ShieldCheckIcon, TrashIcon, UserIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText, toastError } from '@/shared/error'
import { showDialog } from '@/shared/dialog'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { Avatar, BottomActions, Button, EmptyState, ListRow, Pill, PremiumBadge, Screen, SectionHeader, Skeleton } from '@/ui'
import { PlayerReports } from './player-reports'

function PlayerFile({ file }: { file: StaffPlayerScreen }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const identity = usePlayerIdentity()
  const { account, currentSuspension, currentPremium, suspensions, premiums, openReports, closedReports, openReasons, latestReports } = file
  const player = file.profile?.player
  const src = usePlayerAvatar(player)
  const more = openReports > latestReports.length
  /** Sa page permet de donner ou de retirer Premium : elle s'ouvre même sans historique. */
  const premiumOpens = file.actions.includes('GRANT_PREMIUM') || file.actions.includes('REVOKE_PREMIUM')
  /** Une ligne du passé : elle ne s'ouvre que s'il y a quelque chose à lire. */
  const past = (to: string, count: number, open = count > 0) => (open ? ({ control: 'chevron', onClick: () => void navigate(to) } as const) : ({ control: 'value' } as const))
  return (
    <div className="grid gap-8 px-4 pt-2 pb-8">
      <div className="grid gap-3">
        {currentSuspension && (
          <div className="flex flex-wrap items-center gap-2">
            <Pill tone="suspended">{t('moderation.playerSuspendedFor', { reason: suspensionReason(currentSuspension, t) })}</Pill>
            <span className="jo-type-caption text-jo-muted">{staffUntil(currentSuspension.suspendedUntil, t, language)}</span>
          </div>
        )}
        <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
          {player && (
            <ListRow leading={<Avatar name={player.pseudonym} src={src} size="sm" decorative />} label={t('moderation.seeProfile')} control="chevron" onClick={identity.open(player.playerId)} />
          )}
          <ListRow
            icon={ProhibitIcon}
            label={t('moderation.suspensions')}
            value={String(suspensions.length)}
            {...past(ROUTES.moderationPlayerPast(account.userId, 'suspensions'), suspensions.length)}
          />
          <ListRow icon={CheckCircleIcon} label={t('moderation.handledReports')} value={String(closedReports)} {...past(ROUTES.moderationPlayerReports(account.userId, true), closedReports)} />
          <ListRow
            icon={CrownSimpleIcon}
            label={t('premium.title')}
            value={currentPremium ? staffUntil(currentPremium.premiumUntil, t, language) : t('moderation.no')}
            {...past(ROUTES.moderationPlayerPast(account.userId, 'premium'), premiums.length, premiumOpens || premiums.length > 0)}
          />
          <ListRow icon={ShieldCheckIcon} label={t('moderation.role')} value={t(account.staff ? 'moderation.staff' : 'moderation.rolePlayer')} control="value" />
          <ListRow icon={CalendarBlankIcon} label={t('moderation.registered')} value={staffDate(account.createdAt, language)} control="value" last />
        </div>
      </div>
      <PlayerDecisions file={file} />
      {openReports > 0 && (
        <section className="grid gap-3">
          <SectionHeader title={t(openReports > 1 ? 'moderation.fileTodoMany' : 'moderation.fileTodoOne', { count: openReports })} />
          {more && (
            <div className="flex flex-wrap gap-2">
              {openReasons.map((item) => (
                <Pill key={item.reason} tone="wrong">
                  {playerReasonCountLabel(item, t, language)}
                </Pill>
              ))}
            </div>
          )}
          <PlayerReports reports={latestReports} pseudonym={player?.pseudonym} closable={file.actions.includes('CLOSE_REPORTS')} from="file" />
          {more && (
            <Button full variant="gray" tone="neutral" onClick={() => void navigate(ROUTES.moderationPlayerReports(account.userId))}>
              {t('moderation.seeReports', { count: openReports })}
            </Button>
          )}
        </section>
      )}
    </div>
  )
}

/** Ce que le serveur permet sur ce compte, une ligne par décision : clore ses signalements, le suspendre ou le réactiver. */
function PlayerDecisions({ file }: { file: StaffPlayerScreen }) {
  const t = useT()
  const navigate = useNavigate()
  const { actions, account, openReports } = file
  const { userId } = account
  const suspendable = actions.includes('SUSPEND')
  const suspended = actions.includes('REINSTATE')
  const closable = actions.includes('CLOSE_REPORTS')
  if (!closable && !suspendable && !suspended) return null
  return (
    <section className="grid gap-3">
      <SectionHeader title={t('moderation.decisions')} />
      <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
        {closable && (
          <ListRow
            icon={ChecksIcon}
            label={t(openReports > 1 ? 'moderation.closeReports' : 'moderation.closeReport', { count: openReports })}
            onClick={() => void navigate(ROUTES.moderationReportsClosure(userId))}
            last={!suspendable && !suspended}
          />
        )}
        {suspended && <ListRow icon={ArrowCounterClockwiseIcon} label={t('moderation.reactivatePlayer')} onClick={() => void navigate(ROUTES.moderationReinstatement(userId))} last />}
        {suspendable && <ListRow icon={ProhibitIcon} label={t('moderation.suspendPlayer')} destructive onClick={() => void navigate(ROUTES.moderationSuspension(userId))} last />}
      </div>
    </section>
  )
}

/**
 * Dossier d'un joueur (`moderation.md` § 4) : son nom reste dans la barre au défilement, son compte tient en quelques lignes,
 * puis ce qu'il reste à juger. Sa longueur ne dépend pas du nombre de signalements : les motifs les résument, les trois derniers
 * les illustrent, leur page les liste tous.
 */
export function ModerationPlayerPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { userId = '' } = useParams()
  const from = (useLocation().state as { from?: string } | null)?.from
  const back = useBack(ROUTES.moderationPlayers)
  const { data, isError, error, isRefetching, refetch } = useStaffPlayerScreen(userId)
  const remove = useDeletePlayer(userId)
  const known = data && data.account.status !== 'DELETED' ? data : undefined
  const name = known && staffPlayerName(known.account.status, known.profile?.player.pseudonym, t)
  // La suppression quitte l'écran : le dialogue la porte.
  const confirmDeletion = () =>
    showDialog({
      title: t('moderation.deletePlayerTitle', { name: name ?? '' }),
      message: t('moderation.deletePlayerText'),
      tone: 'danger',
      icon: TrashIcon,
      actions: [
        {
          label: t('moderation.deletePlayerConfirm'),
          variant: 'filled',
          tone: 'destructive',
          onClick: () =>
            remove().then(
              () => {
                toast.success(t('moderation.deletePlayerDone'))
                back()
              },
              (failure: unknown) => {
                toastError(failure, t('moderation.deletePlayerError'))
                throw failure
              },
            ),
        },
        { label: t('common.cancel'), variant: 'plain', tone: 'neutral' },
      ],
    })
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
        <div className="grid gap-6 px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
          <Skeleton shape="card" />
        </div>
      )
    if (data.account.status === 'DELETED')
      return (
        <EmptyState
          className="flex-1"
          icon={UserIcon}
          title={t('moderation.reporterDeleted')}
          description={t('moderation.fileDeletedText', { date: staffDate(data.account.createdAt, language) })}
        />
      )
    return <PlayerFile file={data} />
  }
  return (
    <Screen
      back={t(from === 'player' ? 'player.title' : from === 'notifications' ? 'home.notifications' : 'search.players')}
      title={name ?? t('moderation.file')}
      subtitle={known?.account.email}
      badge={known?.profile?.player.premium ? <PremiumBadge size={22} /> : undefined}
      onBack={back}
      bottomBar={
        known?.actions.includes('DELETE') && (
          <BottomActions>
            <Button full size="L" variant="tinted" tone="destructive" icon={TrashIcon} onClick={confirmDeletion}>
              {t('moderation.deletePlayer')}
            </Button>
          </BottomActions>
        )
      }
    >
      {content()}
    </Screen>
  )
}
