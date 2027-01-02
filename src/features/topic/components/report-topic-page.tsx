import { zodResolver } from '@hookform/resolvers/zod'
import {
  CONTENT_NOTICE_CATEGORIES,
  contentNoticeSchema,
  guestContentNoticeSchema,
  MAX_NOTICE_DESCRIPTION,
  MAX_NOTICE_NAME,
  useSessionScreen,
  useSettingsScreen,
  useSubmitContentNotice,
  type ContentNoticeCategory,
} from '@joutio/client/account'
import { useTopicScreen } from '@joutio/client/topics'
import { buildShareUrl } from '@joutio/client/core/share'
import { Controller, useForm } from 'react-hook-form'
import { useParams } from 'react-router-dom'
import { z } from 'zod'
import { useGuest } from '@/features/me'
import { useT, type MessageKey } from '@/lib/i18n'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { Button, Field, FormScreen, ListRow } from '@/ui'
import { toastError } from '@/shared/error'

/** L'adresse et le nom d'un joueur inscrit ne se saisissent pas. */
const NOTICE_BY_MEMBER = contentNoticeSchema.extend({ name: z.string(), email: z.string() })

/**
 * Signaler un sujet depuis sa fiche (2026-11-15) : notification de contenu illicite (LCEN/DSA), traitée par la
 * modération. Lien du sujet, pseudonyme et e-mail du joueur sont remplis d'office ; un invité, sans adresse, donne son nom et la sienne
 * pour recevoir la réponse.
 */
export function ReportTopicPage() {
  return useGuest() ? <ReportTopic guest /> : <MemberReportTopic />
}

function MemberReportTopic() {
  const pseudonym = useSessionScreen().data?.player?.pseudonym
  const email = useSettingsScreen().data?.email
  return <ReportTopic sender={pseudonym && email ? { name: pseudonym, email } : undefined} />
}

/** `sender` : le joueur inscrit, `undefined` le temps de lire son adresse. */
function ReportTopic({ guest = false, sender }: { guest?: boolean; sender?: { name: string; email: string } }) {
  const { topicId = '' } = useParams()
  const t = useT()
  const onClose = useBack(ROUTES.topic(topicId))
  const name = useTopicScreen(topicId).data?.name ?? ''
  const form = useForm({
    resolver: zodResolver(guest ? guestContentNoticeSchema : NOTICE_BY_MEMBER),
    mode: 'onChange',
    defaultValues: { name: '', email: '', description: '', goodFaith: false },
  })
  const report = useSubmitContentNotice()
  const send = ({ category, description, goodFaith, ...given }: { name: string; email: string; category: ContentNoticeCategory; description: string; goodFaith: boolean }) =>
    report.mutate(
      {
        body: {
          ...(sender ?? given),
          quality: category === 'COPYRIGHT' || category === 'IMAGE_RIGHTS' ? 'RIGHTS_HOLDER' : 'THIRD_PARTY',
          contentUrl: buildShareUrl({ kind: 'topic', id: topicId }),
          category,
          description,
          goodFaith,
          rightsEvidence: null,
          website: null,
        },
      },
      { onError: (error) => toastError(error, t('report.error')) },
    )
  const sent = report.isSuccess
  const ready = form.formState.isValid && (guest || sender !== undefined)
  return (
    <FormScreen
      title={sent ? t('report.sent') : t('topicReport.title')}
      subtitle={sent ? undefined : name}
      back={t('pending.topic')}
      onBack={onClose}
      footer={
        sent ? (
          <Button full variant="gray" tone="neutral" onClick={onClose}>
            {t('report.close')}
          </Button>
        ) : (
          <Button full size="L" disabled={!ready} loading={report.isPending} onClick={() => void form.handleSubmit(send)()}>
            {t('report.send')}
          </Button>
        )
      }
    >
      {sent ? (
        <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{t('topicReport.thanks')}</p>
      ) : (
        <div className="grid gap-4">
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <div role="radiogroup" aria-label={t('topicReport.what')} className="overflow-hidden rounded-jo-lg bg-jo-surface">
                {CONTENT_NOTICE_CATEGORIES.map((item, index) => (
                  <ListRow
                    key={item}
                    label={t(`topicReport.reason.${item}` as MessageKey)}
                    sub={t(`topicReport.reason.${item}.sub` as MessageKey)}
                    control="radio"
                    on={field.value === item}
                    onToggle={() => field.onChange(item)}
                    last={index === CONTENT_NOTICE_CATEGORIES.length - 1}
                  />
                ))}
              </div>
            )}
          />
          <Controller
            control={form.control}
            name="description"
            render={({ field }) => (
              <Field
                label={t('topicReport.description')}
                placeholder={t('topicReport.placeholder')}
                multiline
                value={field.value}
                maxLength={MAX_NOTICE_DESCRIPTION}
                onChange={(event) => field.onChange(event.target.value)}
              />
            )}
          />
          {guest && (
            <>
              <Controller
                control={form.control}
                name="name"
                render={({ field }) => <Field label={t('topicReport.name')} autoComplete="name" value={field.value} maxLength={MAX_NOTICE_NAME} onChange={(event) => field.onChange(event.target.value)} onBlur={field.onBlur} />}
              />
              <Controller
                control={form.control}
                name="email"
                render={({ field }) => (
                  <Field
                    label={t('topicReport.email')}
                    hint={t('topicReport.emailHint')}
                    type="email"
                    autoComplete="email"
                    placeholder={t('onboarding.login.emailPlaceholder')}
                    value={field.value}
                    onChange={(event) => field.onChange(event.target.value)}
                    onBlur={field.onBlur}
                  />
                )}
              />
            </>
          )}
          <Controller
            control={form.control}
            name="goodFaith"
            render={({ field }) => (
              <div className="overflow-hidden rounded-jo-lg bg-jo-surface">
                <ListRow label={t('topicReport.goodFaith')} control="check" on={field.value} onToggle={field.onChange} last />
              </div>
            )}
          />
        </div>
      )}
    </FormScreen>
  )
}
