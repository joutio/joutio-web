import { contentOfPages } from '@joutio/client/core'
import { formatNumber } from '@joutio/client/core/i18n'
import { MODERATION_QUEUE_SORTS, noticeCategoryLabel, noticeSummary, useContentNoticesScreen, type ContentNoticeItem, type ModerationQueueSort } from '@joutio/client/moderation'
import { CheckCircleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { SortSheet } from '@/shared/sort-sheet'
import { useBack } from '@/shared/use-back'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, EmptyState, FeedFooter, ListRow, ListSummary, Screen, Segmented, Skeleton } from '@/ui'
import { NoticeVisual } from './notice-visual'

type Tab = 'open' | 'decided'

function Notice({ notice, topicId, last }: { notice: ContentNoticeItem; topicId?: string; last: boolean }) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const navigate = useNavigate()
  return (
    <ListRow
      leading={topicId ? undefined : <NoticeVisual topic={notice.topic} />}
      label={noticeCategoryLabel(notice.category, t)}
      sub={noticeSummary(notice, { inTopic: topicId !== undefined }, t, language)}
      onClick={() => void navigate(ROUTES.moderationNotice(notice.noticeId, topicId))}
      last={last}
    />
  )
}

/**
 * Modération › Contenus (`design/specs/screens/moderation.md` § 6) : les contenus signalés comme illicites, à traiter ou décidés,
 * lus par leur motif. La même liste sert à un seul sujet (`?topic=`), ouverte depuis Mon sujet.
 */
export function ContentNoticesPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const topicId = useSearchParams()[0].get('topic') ?? undefined
  const back = useBack(topicId ? ROUTES.myTopic(topicId) : ROUTES.moderation)
  const [tab, setTab] = useTabParam<Tab>(['open', 'decided'], 'open')
  const [sort, setSort] = useState<ModerationQueueSort>('RECENT')
  const [sortOpen, setSortOpen] = useState(false)
  const list = useContentNoticesScreen({ ...(topicId && { topicId }), decided: tab === 'decided', sort })
  const failed = list.isError && !list.isFetchNextPageError
  // Un signalement décidé entre deux pages décale la suite : une seule ligne par signalement.
  const notices = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page.notices).map((item) => [item.noticeId, item])).values()], [list.data])
  const first = list.data?.pages[0]
  const total = first?.notices.totalElements ?? 0
  const title = t(topicId ? 'workshop.reports' : 'moderation.notices')

  const content = () => {
    if (list.isPending)
      return (
        <div className="px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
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
          title={t('moderation.noticesError')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (notices.length === 0) return <EmptyState className="flex-1" icon={CheckCircleIcon} title={t(tab === 'open' ? 'moderation.todoEmptyTitle' : 'moderation.noDecision')} />
    return (
      <div className="grid gap-4 px-4 pt-1 pb-8">
        <ListSummary
          count={t(total > 1 ? 'moderation.noticesMany' : 'moderation.noticesOne', { count: formatNumber(total, language) })}
          sort={t(MODERATION_QUEUE_SORTS.find(({ value }) => value === sort)?.label ?? 'social.sortRecent')}
          onSort={() => setSortOpen(true)}
        />
        <div>
          <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
            {notices.map((notice, index) => (
              <Notice key={notice.noticeId} notice={notice} topicId={topicId} last={index === notices.length - 1} />
            ))}
          </div>
          <FeedFooter {...feedFooterProps(list, (page) => page.notices)} endLabel={t('workshop.reportsEnd')} />
        </div>
      </div>
    )
  }

  return (
    <Screen
      back={t(topicId ? 'workshop.topic' : 'moderation.title')}
      title={title}
      subtitle={first?.topic?.name}
      onBack={back}
      overlay={<SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={MODERATION_QUEUE_SORTS} value={sort} onChange={setSort} />}
      sticky={
        <div className="px-4 py-2">
          <Segmented
            label={title}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'open', label: t('workshop.todo'), badge: first?.waiting },
              { value: 'decided', label: t('moderation.noticeDecided') },
            ]}
          />
        </div>
      }
    >
      {content()}
    </Screen>
  )
}
