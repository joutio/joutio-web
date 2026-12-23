import { zodResolver } from '@hookform/resolvers/zod'
import {
  CONTENT_NOTICE_CATEGORIES,
  contentNoticeSchema,
  MAX_NOTICE_DESCRIPTION,
  useSessionScreen,
  useSettingsScreen,
  useSubmitContentNotice,
  type ContentNoticeCategory,
} from '@joutio/client/account'
import { buildShareUrl } from '@joutio/client/core/share'
import { Controller, useForm } from 'react-hook-form'
import { useT, type MessageKey } from '@/lib/i18n'
import { toast } from '@/shared/toast'
import { Button, Field, ListRow, MobileSheet } from '@/ui'

/**
 * Signaler un sujet depuis sa fiche (2026-11-15) : notification de contenu illicite (LCEN/DSA), traitée par la
 * modération dans la console. Lien du sujet, pseudonyme et e-mail du joueur sont remplis d'office. La feuille est
 * montée à neuf à chaque ouverture (clé changée par l'appelant).
 */
export function ReportTopicSheet({ open, onClose, topicId, name }: { open: boolean; onClose: () => void; topicId: string; name: string }) {
  const t = useT()
  const pseudonym = useSessionScreen().data?.player?.pseudonym ?? ''
  // L'e-mail du compte vient des réglages, lus seulement feuille ouverte.
  const email = useSettingsScreen({ enabled: open }).data?.email ?? ''
  const form = useForm({
    resolver: zodResolver(contentNoticeSchema),
    mode: 'onChange',
    defaultValues: { description: '', goodFaith: false },
  })
  const report = useSubmitContentNotice()
  const send = ({ category, description, goodFaith }: { category: ContentNoticeCategory; description: string; goodFaith: boolean }) =>
    report.mutate(
      {
        body: {
          name: pseudonym,
          email,
          quality: category === 'COPYRIGHT' || category === 'IMAGE_RIGHTS' ? 'RIGHTS_HOLDER' : 'THIRD_PARTY',
          contentUrl: buildShareUrl({ kind: 'topic', id: topicId }),
          category,
          description,
          goodFaith,
          rightsEvidence: null,
          website: null,
        },
      },
      { onError: () => toast.error(t('report.error'), t('home.errorText')) },
    )
  const sent = report.isSuccess
  const ready = form.formState.isValid && email !== ''
  return (
    <MobileSheet
      open={open}
      onClose={onClose}
      title={sent ? t('report.sent') : t('topicReport.title')}
      subtitle={sent ? undefined : name}
      footer={
        sent ? (
          <Button full variant="gray" tone="neutral" onClick={onClose}>
            {t('report.close')}
          </Button>
        ) : (
          <Button full disabled={!ready} loading={report.isPending} onClick={() => void form.handleSubmit(send)()}>
            {t('report.send')}
          </Button>
        )
      }
    >
      {sent ? (
        <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{t('topicReport.thanks')}</p>
      ) : (
        <div className="grid gap-3">
          <Controller
            control={form.control}
            name="category"
            render={({ field }) => (
              <div role="radiogroup" aria-label={t('topicReport.what')} className="overflow-hidden rounded-jo-lg bg-jo-raised">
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
          <Controller
            control={form.control}
            name="goodFaith"
            render={({ field }) => (
              <div className="overflow-hidden rounded-jo-lg bg-jo-raised">
                <ListRow label={t('topicReport.goodFaith')} control="check" on={field.value} onToggle={field.onChange} last />
              </div>
            )}
          />
        </div>
      )}
    </MobileSheet>
  )
}
