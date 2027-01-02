import { useSessionScreen } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import { QUESTION_CHOICES } from '@joutio/client/game'
import { useApproveQuestion, useModerationScreen, type ModerationQuestionItem, type ModerationSort, type ReportedQuestionItem, type WorkshopQuestionView } from '@joutio/client/workshop'
import { CheckCircleIcon, ProhibitIcon, WarningCircleIcon, WarningIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useT, type Translator } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { SortSheet, type SortOption } from '@/shared/sort-sheet'
import { useBack } from '@/shared/use-back'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, EmptyState, FeedFooter, Segmented, ListRow, ListSummary, ModerationCard, Screen, Skeleton, TabPanel } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { questionsLabel, reasonsLabel, reportsLabel } from '../lib/labels'
import { errorText } from '@/shared/error'

type Tab = 'pending' | 'reports'
/** Questions signalées affichées par tranche. */
const PAGE = 20

const SORTS: readonly SortOption<ModerationSort>[] = [
  { value: 'RECENT', label: 'workshop.sortRecent' },
  { value: 'OLDEST', label: 'workshop.sortOldest' },
]

const answersOf = (question: WorkshopQuestionView) => QUESTION_CHOICES.map((choice) => question.answers[choice] ?? '')

/** Sous-ligne d'une question signalée : suspendue, motifs, nombre de signalements ouverts. */
const reportSub = (item: ReportedQuestionItem, t: Translator) => {
  const rest = `${reasonsLabel(
    t,
    item.reasons.map((entry) => entry.reason),
  )} · ${reportsLabel(t, item.openReports)}`
  return item.suspended ? t('workshop.suspendedPrefix', { rest }) : rest
}

/**
 * Modération (`creation.md` § 1, `ModerationScreen`), comme le mobile : À valider / Signalements, balayables, onglets
 * collés en haut. Approuver retire la question de la file, Rejeter demande un motif, Modifier ouvre l'éditeur. Une ligne
 * de signalement ouvre les Signalements de sa question. À valider se lit en pages du serveur ; les questions signalées
 * arrivent en une fois et s'affichent 20 par 20. Un même tri ordonne les deux files.
 */
export function ModerationPage() {
  const t = useT()
  const navigate = useNavigate()
  const { topicId = '' } = useParams()
  const back = useBack(ROUTES.myTopic(topicId))
  const pseudonym = useSessionScreen().data?.player?.pseudonym ?? ''
  const [sort, setSort] = useState<ModerationSort>('RECENT')
  const [sortOpen, setSortOpen] = useState(false)
  const moderation = useModerationScreen(topicId, sort)
  const approveQuestion = useApproveQuestion()
  const approve = useWorkshopCommand({ success: 'workshop.approved', error: 'workshop.approveError' })
  const [tab, setTab] = useTabParam<Tab>(['pending', 'reports'], 'pending')
  const [reportPages, setReportPages] = useState(1)
  const [approving, setApproving] = useState<string>()
  const first = moderation.data?.pages[0]
  const pending = useMemo(() => contentOfPages(moderation.data?.pages, (page) => page.pending), [moderation.data])
  const pendingTotal = first?.pending.totalElements ?? 0
  const reported = first?.reported ?? []
  const shownReports = reported.slice(0, reportPages * PAGE)
  const author = (item: ModerationQuestionItem) => (item.mine ? pseudonym : t('workshop.roleWriter'))
  const summary = (total: number) => (
    <ListSummary
      count={questionsLabel(t, total)}
      sort={t(sort === 'OLDEST' ? 'workshop.sortOldest' : 'workshop.sortRecent')}
      onSort={() => setSortOpen(true)}
    />
  )
  const loading = (
    <div className="grid content-start gap-3 px-4" aria-label={t('common.loading')}>
      <Skeleton shape="card" className="h-40" />
      <Skeleton shape="card" className="h-40" />
    </div>
  )

  if (moderation.isError && !first)
    return (
      <Screen back={t('workshop.topic')} title={t('workshop.moderation')} onBack={back}>
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('workshop.moderationUnavailable')}
          description={errorText(moderation.error)}
          action={
            <Button loading={moderation.isRefetching} onClick={() => void moderation.refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      </Screen>
    )

  return (
    <Screen
      back={t('workshop.topic')}
      title={t('workshop.moderation')}
      onBack={back}
      overlay={<SortSheet open={sortOpen} onClose={() => setSortOpen(false)} sorts={SORTS} value={sort} onChange={setSort} />}
      sticky={
        <div className="px-4 pt-1 pb-3">
          <Segmented tabs
            label={t('workshop.moderation')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'pending', label: t('workshop.toValidate'), badge: pendingTotal },
              { value: 'reports', label: t('workshop.reportsTab'), badge: reported.length },
            ]}
          />
        </div>
      }
    >
      <TabPanel
        value={tab}
        pages={[
          {
            value: 'pending',
            content: moderation.isPending ? (
              loading
            ) : pending.length === 0 ? (
              <EmptyState icon={CheckCircleIcon} title={t('workshop.nothingToValidate')} description={t('workshop.nothingToValidateText')} />
            ) : (
              <div className="grid content-start gap-3 px-4 pt-1 pb-8">
                {summary(pendingTotal)}
                {pending.map((item) => {
                  const { questionId } = item.question
                  return (
                    <ModerationCard
                      key={questionId}
                      author={author(item)}
                      question={item.question.text}
                      answers={answersOf(item.question)}
                      correct={QUESTION_CHOICES.indexOf(item.correctAnswer)}
                      busy={approve.pending && approving === questionId ? 'approve' : undefined}
                      onApprove={() => {
                        setApproving(questionId)
                        approve.run(() => approveQuestion.mutateAsync({ path: { questionId } }))
                      }}
                      onReject={() => void navigate(ROUTES.rejectQuestion(topicId, questionId))}
                      onEdit={() => void navigate(ROUTES.questionEditor(topicId, questionId))}
                    />
                  )
                })}
                <FeedFooter {...feedFooterProps(moderation, (page) => page.pending)} endLabel={t('workshop.validateEnd')} />
              </div>
            ),
          },
          {
            value: 'reports',
            content: moderation.isPending ? (
              loading
            ) : reported.length === 0 ? (
              <EmptyState icon={CheckCircleIcon} title={t('workshop.noReport')} description={t('workshop.noReportText')} />
            ) : (
              <div className="grid content-start gap-3 px-4 pt-1 pb-8">
                {summary(reported.length)}
                <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
                  {shownReports.map((item, index) => (
                    <ListRow
                      key={item.questionId}
                      icon={item.suspended ? ProhibitIcon : WarningIcon}
                      label={item.text}
                      sub={reportSub(item, t)}
                      control="chevron"
                      onClick={() => void navigate(ROUTES.questionReports(topicId, item.questionId))}
                      last={index === shownReports.length - 1}
                    />
                  ))}
                </div>
                <FeedFooter
                  state={shownReports.length < reported.length ? 'more' : 'end'}
                  pages={reportPages}
                  remaining={reported.length - shownReports.length}
                  onLoadMore={() => setReportPages((value) => value + 1)}
                  onRetry={() => setReportPages((value) => value + 1)}
                  endLabel={t('workshop.reportsEnd')}
                />
              </div>
            ),
          },
        ]}
      />
    </Screen>
  )
}
