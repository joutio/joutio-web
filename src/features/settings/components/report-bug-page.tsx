import { zodResolver } from '@hookform/resolvers/zod'
import { bugReportSchema, MAX_BUG_DESCRIPTION, useReportBug } from '@joutio/client/account'
import { useForm, useWatch } from 'react-hook-form'
import { config } from '@/lib/config'
import { useT } from '@/lib/i18n'
import { toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useImageUpload } from '@/shared/use-image-upload'
import { Button, Field, FormScreen, ImagePicker, SectionHeader } from '@/ui'

/** Longueur que le serveur garde de l'appareil (`ReportBugRequest`). */
const MAX_DEVICE = 300

/** Signaler un bug (`reglages.md` § 6) : ce qui ne va pas et, facultative, une capture. Les versions et le navigateur sont joints. */
export function ReportBugPage() {
  const t = useT()
  const onClose = useBack(ROUTES.settingsPage('help'))
  const form = useForm({ resolver: zodResolver(bugReportSchema), mode: 'onChange', defaultValues: { description: '', screenshotUrl: '' } })
  const [description, screenshotUrl] = useWatch({ control: form.control, name: ['description', 'screenshotUrl'] })
  const screenshot = useImageUpload((url) => form.setValue('screenshotUrl', url))
  const report = useReportBug()
  const sent = report.isSuccess
  const send = (values: { description: string; screenshotUrl: string }) =>
    report.mutate(
      {
        body: {
          description: values.description,
          screenshotUrl: values.screenshotUrl || null,
          platform: 'WEB',
          appVersion: config.version,
          clientVersion: config.clientVersion,
          device: navigator.userAgent.slice(0, MAX_DEVICE),
        },
      },
      { onError: (error) => toastError(error, t('report.error')) },
    )
  return (
    <FormScreen
      title={sent ? t('report.sent') : t('help.reportBug')}
      back={t('settings.help')}
      onBack={onClose}
      footer={
        sent ? (
          <Button full variant="gray" tone="neutral" onClick={onClose}>
            {t('report.close')}
          </Button>
        ) : (
          <Button full size="L" disabled={!form.formState.isValid || screenshot.uploading} loading={report.isPending} onClick={() => void form.handleSubmit(send)()}>
            {t('report.send')}
          </Button>
        )
      }
    >
      {sent ? (
        <p className="jo-type-callout m-0 text-center text-pretty text-jo-muted">{t('bugReport.thanks')}</p>
      ) : (
        <>
          <Field
            label={t('bugReport.what')}
            placeholder={t('bugReport.placeholder')}
            multiline
            value={description}
            maxLength={MAX_BUG_DESCRIPTION}
            counter={`${description.length} / ${MAX_BUG_DESCRIPTION}`}
            onChange={(event) => form.setValue('description', event.target.value, { shouldValidate: true })}
          />
          <section className="grid gap-3">
            <SectionHeader title={t('bugReport.screenshot')} />
            <ImagePicker
              image={screenshotUrl || undefined}
              hint={screenshot.progressHint}
              progress={screenshot.progress}
              onPick={screenshot.pick}
              onRemove={() => form.setValue('screenshotUrl', '')}
            />
            {screenshot.field}
          </section>
          <p className="jo-type-caption m-0 text-pretty text-jo-muted">{t('bugReport.attached')}</p>
        </>
      )}
    </FormScreen>
  )
}
