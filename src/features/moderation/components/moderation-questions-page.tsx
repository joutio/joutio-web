import { contentOfPages } from '@joutio/client/core'
import { MODERATION_QUESTION_FILTERS, MODERATION_QUESTION_SORTS, moderationQuestionSummary, useModerationQuestionsScreen, type StaffQuestionItem } from '@joutio/client/moderation'
import { ArrowsDownUpIcon, CheckCircleIcon, ProhibitIcon, WarningCircleIcon, WarningIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, Chip, EmptyState, FeedFooter, ListRow, MobileSheet, RadioGroup, Screen, Skeleton } from '@/ui'
import { useQuestionFilters } from '../hooks/use-question-filters'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

const iconOf = ({ status, openReports }: StaffQuestionItem) => (status === 'SUSPENDED' ? ProhibitIcon : openReports > 0 ? WarningIcon : CheckCircleIcon)

function Loading() {
  const t = useT()
  return (
    <div className={CARD} aria-label={t('common.loading')}>
      {Array.from({ length: 8 }, (_, index) => (
        <div key={index} className="grid min-h-16 content-center gap-2 px-4 py-2">
          <Skeleton width="80%" />
          <Skeleton width="55%" />
        </div>
      ))}
    </div>
  )
}

/** Modération › Questions (`design/specs/screens/moderation.md` § 4) : les questions signalées de tous les sujets. */
export function ModerationQuestionsPage() {
  const t = useT()
  const navigate = useNavigate()
  const { search } = useLocation()
  const back = useBack(ROUTES.moderation)
  const { filters, query, change } = useQuestionFilters()
  const [sheetOpen, setSheetOpen] = useState(false)
  const list = useModerationQuestionsScreen(query)
  // Un échec de chargement ou de rafraîchissement remplace la liste ; seul l'échec de la page suivante la garde.
  const failed = list.isError && !list.isFetchNextPageError
  // Une question signalée entre deux pages remonte dans l'ordre et peut revenir : une seule ligne par question.
  const items = useMemo(() => [...new Map(contentOfPages(list.data?.pages, (page) => page).map((item) => [item.questionId, item])).values()], [list.data])
  const count = failed ? 0 : (list.data?.pages[0]?.totalElements ?? 0)
  const sortLabel = t(MODERATION_QUESTION_SORTS.find(({ value }) => value === filters.sort)?.label ?? 'moderation.sortRecentReport')
  const todo = filters.filter === 'todo'

  const content = () => {
    if (list.isPending)
      return (
        <div className="px-4 pt-1 pb-8">
          <Loading />
        </div>
      )
    if (failed)
      return (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('workshop.questionsError')}
          description={errorText(list.error)}
          action={
            <Button loading={list.isRefetching} onClick={() => void list.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      )
    if (items.length === 0)
      return (
        <EmptyState
          className="flex-1"
          icon={CheckCircleIcon}
          title={t(todo ? 'moderation.todoEmptyTitle' : 'moderation.questionsHandledTitle')}
          description={t(todo ? 'moderation.questionsTodoText' : 'moderation.questionsHandledText')}
        />
      )
    return (
      <div className="px-4 pt-1 pb-8">
        <div className={CARD}>
          {items.map((item, index) => (
            <ListRow
              key={item.questionId}
              icon={iconOf(item)}
              label={item.text}
              sub={moderationQuestionSummary(item, t)}
              control="chevron"
              onClick={() => void navigate({ pathname: ROUTES.moderationQuestion(item.questionId), search })}
              last={index === items.length - 1}
            />
          ))}
        </div>
        <FeedFooter {...feedFooterProps(list)} endLabel={t('workshop.questionsEnd')} />
      </div>
    )
  }

  return (
    <Screen
      back={t('moderation.title')}
      title={t('workshop.questions')}
      onBack={back}
      overlay={
        <MobileSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title={t('topics.sortBy')}>
          <RadioGroup label={t('topics.sortBy')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
            {MODERATION_QUESTION_SORTS.map(({ value, label }, index) => (
              <ListRow
                key={value}
                label={t(label)}
                control="radio"
                on={filters.sort === value}
                onToggle={() => {
                  change({ sort: value })
                  setSheetOpen(false)
                }}
                last={index === MODERATION_QUESTION_SORTS.length - 1}
              />
            ))}
          </RadioGroup>
        </MobileSheet>
      }
    >
      <div className="flex flex-none gap-2 px-4 pt-2">
        {MODERATION_QUESTION_FILTERS.map(({ value, label }) => (
          <Chip key={value} selected={filters.filter === value} className="flex-none" onClick={() => change({ filter: value })}>
            {t(label)}
          </Chip>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-3">
        <span className="jo-type-callout text-jo-muted">{t(count > 1 ? 'workshop.questionsMany' : 'workshop.questionsOne', { count })}</span>
        <Chip icon={ArrowsDownUpIcon} className="flex-none" onClick={() => setSheetOpen(true)}>
          {sortLabel}
        </Chip>
      </div>
      {content()}
    </Screen>
  )
}
