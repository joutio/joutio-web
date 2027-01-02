import { contentOfPages } from '@joutio/client/core'
import { formatNumber } from '@joutio/client/core/i18n'
import { bugSummary, MODERATION_QUEUE_SORTS, useBugReportsScreen, type ModerationQueueSort } from '@joutio/client/moderation'
import { CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { SortSheet } from '@/shared/sort-sheet'
import { useBack } from '@/shared/use-back'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, EmptyState, FeedFooter, ListRow, ListSummary, Screen, Segmented, Skeleton } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

type Tab = 'open' | 'closed'

/** Modération › Bugs (`design/specs/screens/moderation.md` § 9) : les bugs signalés, à traiter ou traités. */
export function BugReportsPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  const back = useBack(ROUTES.moderation)
  const [tab, setTab] = useTabParam<Tab>(['open', 'closed'], 'open')
  const [sort, setSort] = useState<ModerationQueueSort>('RECENT')
  const [sortOpen, setSortOpen] = useState(false)
  const list = useBugReportsScreen({ closed: tab === 'closed', sort })
  const failed = list.isError && !list.isFetchNextPageError
  // Un bug traité entre deux pages décale la suite : une seule ligne par bug.
  const bugs = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page.bugs).map((bug) => [bug.bugId, bug])).values()], [list.data])
  const first = list.data?.pages[0]
  const total = first?.bugs.totalElements ?? 0

  const content = () => {
    if (list.isPending)
      return (
        <div className="px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <div className={CARD}>
            {Array.from({ length: 6 }, (_, index) => (
              <Skeleton key={index} shape="row" />
            ))}
          </div>
        </div>
      )
    if (failed)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.bugsError')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (bugs.length === 0) return <EmptyState className="flex-1" icon={CheckCircleIcon} title={t(tab === 'open' ? 'moderation.todoEmptyTitle' : 'moderation.bugsNoneClosed')} />
    return (
      <div className="grid gap-4 px-4 pt-1 pb-8">
        <ListSummary
          count={t(total > 1 ? 'moderation.bugsMany' : 'moderation.bugsOne', { count: formatNumber(total, language) })}
          sort={t(MODERATION_QUEUE_SORTS.find(({ value }) => value === sort)?.label ?? 'social.sortRecent')}
          onSort={() => setSortOpen(true)}
        />
        <div>
          <div className={CARD}>
            {bugs.map((bug, index) => (
              <ListRow
                key={bug.bugId}
                label={bug.description}
                truncate
                sub={bugSummary(bug, t, language)}
                onClick={() => void navigate(ROUTES.moderationBug(bug.bugId))}
                last={index === bugs.length - 1}
              />
            ))}
          </div>
          <FeedFooter {...feedFooterProps(list, (page) => page.bugs)} endLabel={t('moderation.bugsEnd')} />
        </div>
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.title')}
      title={t('moderation.bugs')}
      onBack={back}
      overlay={<SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={MODERATION_QUEUE_SORTS} value={sort} onChange={setSort} />}
      sticky={
        <div className="px-4 py-2">
          <Segmented
            label={t('moderation.bugs')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'open', label: t('workshop.todo'), badge: first?.waiting },
              { value: 'closed', label: t('moderation.bugsClosed') },
            ]}
          />
        </div>
      }
    >
      {content()}
    </Screen>
  )
}
