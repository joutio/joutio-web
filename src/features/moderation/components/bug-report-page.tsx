import { bugContext, bugPlatformLabel, bugState, useBugReportScreen, useCloseBugReport, type BugReportScreen } from '@joutio/client/moderation'
import { CheckCircleIcon, EnvelopeSimpleIcon, WarningCircleIcon } from '@phosphor-icons/react'
import { useParams } from 'react-router-dom'
import { usePlayerIdentity } from '@/features/me'
import { useLanguageStore, useT } from '@/lib/i18n'
import { usePlayerAvatar } from '@/shared/avatar'
import { errorText, toastError } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { Avatar, BottomActions, Button, EmptyState, ListRow, Screen, SectionHeader, Skeleton } from '@/ui'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

function BugFile({ bug }: { bug: BugReportScreen }) {
  const t = useT()
  const identity = usePlayerIdentity()
  const { description, screenshotUrl, reporter, email } = bug
  const src = usePlayerAvatar(reporter ?? undefined)
  const context = bugContext(bug)
  return (
    <div className="grid gap-8 px-4 pt-2 pb-8">
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.bugDescription')} />
        <div className={`${CARD} p-4`}>
          <p className="jo-type-body m-0 text-pretty whitespace-pre-line wrap-anywhere">{description}</p>
        </div>
      </section>
      {screenshotUrl && (
        <section className="grid gap-3">
          <SectionHeader title={t('bugReport.screenshot')} />
          {/* L'image entière, jamais recadrée. */}
          <img src={screenshotUrl} alt={t('bugReport.screenshot')} className="mx-auto max-h-[70cqh] max-w-full rounded-jo-md object-contain" />
        </section>
      )}
      {(reporter ?? email) && (
        <section className="grid gap-3">
          <SectionHeader title={t('moderation.noticeBy')} />
          <div className={CARD}>
            {reporter && (
              <ListRow
                leading={<Avatar name={reporter.pseudonym} src={src} size="sm" decorative />}
                label={reporter.pseudonym}
                sub={t('moderation.seeProfile')}
                onClick={identity.open(reporter.playerId)}
                last={!email}
              />
            )}
            {email && (
              <ListRow icon={EnvelopeSimpleIcon} label={t('moderation.noticeReply')} sub={email} onClick={() => window.location.assign(`mailto:${encodeURIComponent(email)}`)} last />
            )}
          </div>
        </section>
      )}
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.bugContext')} />
        <div className={CARD}>
          {context.map(({ label, value }, index) => (
            <ListRow key={label} label={t(label)} sub={value} control="none" last={index === context.length - 1} />
          ))}
        </div>
      </section>
    </div>
  )
}

/** Un bug signalé (`moderation.md` § 9) : ce qui ne va pas, la capture, qui l'a signalé, et de quoi le reproduire. */
export function BugReportPage() {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const { bugId = '' } = useParams()
  const back = useBack(ROUTES.moderationBugs)
  const { data, isError, error, isRefetching, refetch } = useBugReportScreen(bugId)
  const closing = useCloseBugReport()
  const close = () =>
    closing.mutate({ path: { id: bugId } }, { onSuccess: () => toast.success(t('moderation.bugCloseDone')), onError: (failure) => toastError(failure, t('moderation.bugCloseError')) })
  return (
    <Screen
      back={t('moderation.bugs')}
      title={data ? bugPlatformLabel(data.platform, t) : t('moderation.bug')}
      subtitle={data && bugState(data, t, language)}
      onBack={back}
      bottomBar={
        data?.actions.includes('CLOSE') && (
          <BottomActions>
            <Button full size="L" icon={CheckCircleIcon} loading={closing.isPending} onClick={close}>
              {t('moderation.bugClose')}
            </Button>
          </BottomActions>
        )
      }
    >
      {data ? (
        <BugFile bug={data} />
      ) : isError ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.bugError')}
          description={errorText(error)}
          action={
            <Button loading={isRefetching} onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-4 px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <Skeleton shape="card" />
          <Skeleton shape="card" />
        </div>
      )}
    </Screen>
  )
}
