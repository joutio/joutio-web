import { zodResolver } from '@hookform/resolvers/zod'
import { useSessionScreen } from '@joutio/client/account'
import { contentOfPages } from '@joutio/client/core'
import { QUESTION_CHOICES } from '@joutio/client/game'
import { MAX_REJECT, rejectQuestionSchema, useApproveQuestion, useModerationScreen, useRejectQuestion, type ModerationQuestionItem, type ReportedQuestionItem, type WorkshopQuestionView } from '@joutio/client/workshop'
import { CheckCircleIcon, ProhibitIcon, WarningCircleIcon, WarningIcon } from '@phosphor-icons/react'
import { useMemo, useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { useT, type Translator } from '@/lib/i18n'
import { feedFooterProps } from '@/shared/paging'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useTabParam } from '@/shared/use-tab-param'
import { Button, EmptyState, FeedFooter, Field, JoutioTabs, ListRow, MobileSheet, MobileTopBar, ModerationCard, Screen, Skeleton, StickyBar, TabsScrollView } from '@/ui'
import { useWorkshopCommand } from '../hooks/use-workshop'
import { reasonsLabel, reportsLabel } from '../lib/labels'

type Tab = 'pending' | 'reports'
/** Questions signalées affichées par tranche. */
const PAGE = 20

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
 * arrivent en une fois et s'affichent 20 par 20.
 */
export function ModerationPage() {
  const t = useT()
  const navigate = useNavigate()
  const { topicId = '' } = useParams()
  const back = useBack(ROUTES.myTopic(topicId))
  const pseudonym = useSessionScreen().data?.player?.pseudonym ?? ''
  const moderation = useModerationScreen(topicId)
  const approveQuestion = useApproveQuestion()
  const rejectQuestion = useRejectQuestion()
  const approve = useWorkshopCommand({ success: 'workshop.approved', error: 'workshop.approveError' })
  const reject = useWorkshopCommand({ success: 'workshop.rejected', error: 'workshop.rejectError' })
  const [tab, setTab] = useTabParam<Tab>(['pending', 'reports'], 'pending')
  const [reportPages, setReportPages] = useState(1)
  const [rejecting, setRejecting] = useState<ModerationQuestionItem>()
  const rejectForm = useForm({ resolver: zodResolver(rejectQuestionSchema), mode: 'onChange', defaultValues: { reason: '' } })
  const onReject = rejectForm.handleSubmit(({ reason }) => {
    if (!rejecting) return
    const { questionId } = rejecting.question
    reject.run(
      () => rejectQuestion.mutateAsync({ path: { questionId }, body: { reason } }),
      () => setRejecting(undefined),
    )
  })

  const first = moderation.data?.pages[0]
  const pending = useMemo(() => contentOfPages(moderation.data?.pages, (page) => page.pending), [moderation.data])
  const pendingTotal = first?.pending.totalElements ?? 0
  const reported = first?.reported ?? []
  const shownReports = reported.slice(0, reportPages * PAGE)
  const author = (item: ModerationQuestionItem) => (item.mine ? pseudonym : t('workshop.roleWriter'))
  const loading = (
    <div className="grid content-start gap-3 px-4" aria-label={t('common.loading')}>
      <Skeleton shape="card" className="h-40" />
      <Skeleton shape="card" className="h-40" />
    </div>
  )

  if (moderation.isError && !first)
    return (
      <Screen header={<MobileTopBar variant="inline" back={t('workshop.topic')} title={t('workshop.moderation')} onBack={back} />}>
        <EmptyState
          className="pt-16"
          icon={WarningCircleIcon}
          title={t('workshop.moderationUnavailable')}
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
      header={<MobileTopBar variant="inline" back={t('workshop.topic')} title={t('workshop.moderation')} onBack={back} />}
      overlay={
        <MobileSheet
          open={rejecting !== undefined}
          onClose={() => setRejecting(undefined)}
          title={t('workshop.rejectTitle')}
          footer={
            <Button full variant="tinted" tone="destructive" disabled={!rejectForm.formState.isValid} loading={reject.pending} onClick={() => void onReject()}>
              {t('workshop.reject')}
            </Button>
          }
        >
          <Controller
            control={rejectForm.control}
            name="reason"
            render={({ field }) => (
              <Field
                label={t('workshop.rejectReason')}
                placeholder={t('workshop.rejectPlaceholder')}
                multiline
                value={field.value}
                maxLength={MAX_REJECT}
                counter={`${field.value.length} / ${MAX_REJECT}`}
                onChange={(event) => field.onChange(event.target.value)}
              />
            )}
          />
        </MobileSheet>
      }
    >
      <div className="flex min-h-full flex-col">
        <StickyBar className="flex-none px-4 pt-1 pb-3">
          <JoutioTabs
            label={t('workshop.moderation')}
            value={tab}
            onChange={setTab}
            options={[
              { value: 'pending', label: t('workshop.toValidate', { count: pendingTotal }) },
              { value: 'reports', label: t('workshop.reportsTab', { count: reported.length }) },
            ]}
          />
        </StickyBar>
        <div className="min-h-0 flex-1">
          <TabsScrollView
            fill
            value={tab}
            onChange={setTab}
            pages={[
              {
                value: 'pending',
                content: moderation.isPending ? (
                  loading
                ) : pending.length === 0 ? (
                  <EmptyState icon={CheckCircleIcon} title={t('workshop.nothingToValidate')} description={t('workshop.nothingToValidateText')} />
                ) : (
                  <div className="grid content-start gap-3 px-4 pb-8">
                    {pending.map((item) => {
                      const { questionId } = item.question
                      return (
                        <ModerationCard
                          key={questionId}
                          author={author(item)}
                          question={item.question.text}
                          answers={answersOf(item.question)}
                          correct={QUESTION_CHOICES.indexOf(item.correctAnswer)}
                          onApprove={() => approve.run(() => approveQuestion.mutateAsync({ path: { questionId } }))}
                          onReject={() => {
                            rejectForm.reset()
                            setRejecting(item)
                          }}
                          onEdit={() => void navigate(ROUTES.questionEditor(topicId, questionId))}
                        />
                      )
                    })}
                    <FeedFooter {...feedFooterProps(moderation)} endLabel={t('workshop.validateEnd')} />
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
                  <div className="px-4 pb-8">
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
                      className="pt-4"
                      state={shownReports.length < reported.length ? 'more' : 'end'}
                      pages={reportPages}
                      onLoadMore={() => setReportPages((value) => value + 1)}
                      onRetry={() => setReportPages((value) => value + 1)}
                      endLabel={t('workshop.reportsEnd')}
                    />
                  </div>
                ),
              },
            ]}
          />
        </div>
      </div>
    </Screen>
  )
}
