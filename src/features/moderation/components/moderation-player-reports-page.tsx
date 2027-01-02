import { contentOfPages } from '@joutio/client/core'
import {
  MODERATION_PLAYER_REASONS,
  playerReasonCountLabel,
  useStaffPlayerReportsScreen,
  useStaffPlayerScreen,
} from '@joutio/client/moderation'
import type { PlayerReportReason } from '@joutio/client/player'
import { CheckCircleIcon, ChecksIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, Chip, EmptyState, FeedFooter, ListRow, Screen, Segmented, Skeleton } from '@/ui'
import { PlayerReports } from './player-reports'

type Tab = 'open' | 'closed'

/** Onglet et motif choisis, dans l'adresse : on les retrouve en revenant de la fiche d'un auteur. */
function useReportFilters() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.has('closed') ? 'closed' : 'open'
  const reason = MODERATION_PLAYER_REASONS.find((value) => value === params.get('reason'))
  const change = (nextTab: Tab, nextReason?: PlayerReportReason) =>
    setParams({ ...(nextTab === 'closed' && { closed: '1' }), ...(nextReason && { reason: nextReason }) }, { replace: true })
  return { tab, reason, change }
}

/** Tous les signalements d'un joueur (`moderation.md` § 4) : à traiter ou traités, filtrés par motif. */
export function ModerationPlayerReportsPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { userId = '' } = useParams()
  const back = useBack(ROUTES.moderationPlayer(userId))
  const { tab, reason, change } = useReportFilters()
  const navigate = useNavigate()
  const file = useStaffPlayerScreen(userId).data
  const pseudonym = file?.profile?.player.pseudonym
  const closable = file?.actions.includes('CLOSE_REPORTS') ?? false
  const list = useStaffPlayerReportsScreen(userId, { closed: tab === 'closed', ...(reason && { reason }) })
  // Un échec de chargement ou de rafraîchissement remplace la liste ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Un signalement clos entre deux pages décale la suite : une seule carte par signalement.
  const reports = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page.reports).map((item) => [item.report.reportId, item])).values()], [list.data])
  const first = list.data?.pages[0]
  const reasons = first?.reasons ?? []

  const content = () => {
    if (list.isPending)
      return (
        <div className="grid gap-3 px-4 pt-2" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
          <Skeleton shape="card" />
        </div>
      )
    if (failed)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.fileError')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (reports.length === 0) return <EmptyState className="flex-1" icon={CheckCircleIcon} title={t(tab === 'open' ? 'moderation.todoEmptyTitle' : 'moderation.noHandledReport')} />
    return (
      <div className="px-4 pt-2 pb-8">
        {/* Tous ceux qui attendent, quel que soit le motif affiché. */}
        {file && closable && tab === 'open' && (
          <div className="mb-4 overflow-hidden rounded-jo-lg bg-jo-surface">
            <ListRow
              icon={ChecksIcon}
              label={t(file.openReports > 1 ? 'moderation.closeReports' : 'moderation.closeReport', { count: file.openReports })}
              onClick={() => void navigate(ROUTES.moderationReportsClosure(userId), { state: { from: 'reports' } })}
              last
            />
          </div>
        )}
        <PlayerReports reports={reports} pseudonym={pseudonym} closable={closable} from="reports" />
        <FeedFooter {...feedFooterProps(list, (page) => page.reports)} endLabel={t('workshop.reportsEnd')} />
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.file')}
      title={t('workshop.reports')}
      subtitle={pseudonym}
      onBack={back}
      sticky={
        <div className="grid gap-3 px-4 py-2">
          <Segmented
            label={t('workshop.reports')}
            value={tab}
            onChange={(next: Tab) => change(next)}
            options={[
              { value: 'open', label: t('workshop.todo') },
              { value: 'closed', label: t('moderation.handled') },
            ]}
          />
          {/* Quand le dernier signalement du motif choisi vient d'être clos, « Tous » permet d'en sortir. */}
          {(reasons.length > 1 || reason) && (
            <div className="jo-no-scrollbar -mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4">
              <Chip selected={!reason} className="flex-none" onClick={() => change(tab)}>
                {t('common.dotPair', { a: t('home.all'), b: String(first?.total ?? 0) })}
              </Chip>
              {reasons.map((item) => (
                <Chip key={item.reason} selected={reason === item.reason} className="flex-none" onClick={() => change(tab, item.reason)}>
                  {playerReasonCountLabel(item, t, language)}
                </Chip>
              ))}
            </div>
          )}
        </div>
      }
    >
      {content()}
    </Screen>
  )
}
