import { zodResolver } from '@hookform/resolvers/zod'
import {
  decideContentNoticeSchema,
  MAX_NOTICE_REASON,
  NOTICE_DECISIONS,
  noticeAddress,
  useContentNoticeScreen,
  useDecideContentNotice,
  type ContentNoticeScreen,
  type DecideContentNoticeInput,
  type DecideContentNoticeValues,
} from '@joutio/client/moderation'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Navigate, useParams, useSearchParams } from 'react-router-dom'
import { useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { Button, EmptyState, Field, FormScreen, ListRow, RadioGroup, Screen, SectionHeader, Skeleton } from '@/ui'
import { useDecision } from '../hooks/use-decision'

/** Le signalement tel qu'il était à l'ouverture : la décision prise le fait relire avant que l'écran ne parte. */
function NoticeDecisionForm({ opened, topicId, back }: { opened: ContentNoticeScreen; topicId?: string; back: () => void }) {
  const t = useT()
  const [notice] = useState(opened)
  const decideNotice = useDecideContentNotice(notice.noticeId)
  const { pending, decide } = useDecision('moderation.decideError')
  const { control, formState, handleSubmit } = useForm<DecideContentNoticeInput, unknown, DecideContentNoticeValues>({
    resolver: zodResolver(decideContentNoticeSchema),
    mode: 'onChange',
    defaultValues: { reason: '' },
  })
  if (!notice.actions.includes('DECIDE')) return <Navigate to={ROUTES.moderationNotice(notice.noticeId, topicId)} replace />
  const submit = handleSubmit((values) =>
    decide(
      () => decideNotice(values),
      () => {
        toast.success(t('moderation.decideDone'))
        back()
      },
    ),
  )
  return (
    <FormScreen
      title={t('moderation.decide')}
      subtitle={notice.topic?.name ?? noticeAddress(notice.contentUrl)}
      back={t('moderation.notice')}
      onBack={back}
      footer={
        <Button full size="L" disabled={!formState.isValid} loading={pending} onClick={() => void submit()}>
          {t('moderation.decideSubmit')}
        </Button>
      }
    >
      <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t('moderation.decideText')}</p>
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.noticeOutcome')} />
        <Controller
          control={control}
          name="decision"
          render={({ field }) => (
            <RadioGroup label={t('moderation.noticeOutcome')} className="overflow-hidden rounded-jo-lg bg-jo-surface">
              {NOTICE_DECISIONS.map(({ value, label, hint }, index) => (
                <ListRow key={value} label={t(label)} sub={t(hint)} control="radio" on={field.value === value} onToggle={() => field.onChange(value)} last={index === NOTICE_DECISIONS.length - 1} />
              ))}
            </RadioGroup>
          )}
        />
      </section>
      <Controller
        control={control}
        name="reason"
        render={({ field }) => (
          <Field
            label={t('moderation.reason')}
            placeholder={t('moderation.decidePlaceholder')}
            multiline
            value={field.value}
            maxLength={MAX_NOTICE_REASON}
            counter={`${field.value.length} / ${MAX_NOTICE_REASON}`}
            onChange={(event) => field.onChange(event.target.value)}
          />
        )}
      />
    </FormScreen>
  )
}

/** Décider d'un contenu signalé (`moderation.md` § 6) : la suite donnée et son motif, obligatoires, sans défaut. */
export function DecideNoticePage() {
  const t = useT()
  const { noticeId = '' } = useParams()
  const topicId = useSearchParams()[0].get('topic') ?? undefined
  const back = useBack(ROUTES.moderationNotice(noticeId, topicId))
  const { data, isError, error, isRefetching, refetch } = useContentNoticeScreen(noticeId)
  if (data) return <NoticeDecisionForm opened={data} topicId={topicId} back={back} />
  return (
    <Screen title={t('moderation.decide')} back={t('moderation.notice')} onBack={back}>
      {isError ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.noticeError')}
          description={errorText(error)}
          action={
            <Button loading={isRefetching} onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
        </div>
      )}
    </Screen>
  )
}
