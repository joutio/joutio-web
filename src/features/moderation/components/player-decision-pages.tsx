import { zodResolver } from '@hookform/resolvers/zod'
import {
  closePlayerReportsSchema,
  grantPremiumSchema,
  MAX_STAFF_NOTE,
  PREMIUM_DURATIONS,
  premiumRevocationText,
  reinstatementText,
  reinstatePlayerSchema,
  REPORT_OUTCOMES,
  revokePremiumSchema,
  staffPlayerName,
  SUSPENSION_DURATIONS,
  suspendPlayerSchema,
  suspensionReasonLabel,
  useClosePlayerReports,
  useGrantPremium,
  useReinstatePlayer,
  useRevokePremium,
  useStaffPlayerScreen,
  useSuspendPlayer,
  type ClosePlayerReportsInput,
  type ClosePlayerReportsValues,
  type GrantPremiumInput,
  type GrantPremiumValues,
  type StaffPlayerAction,
  type StaffPlayerScreen,
  type SuspendPlayerInput,
  type SuspendPlayerValues,
} from '@joutio/client/moderation'
import { WarningCircleIcon } from '@phosphor-icons/react'
import { useState, type ReactNode } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { useLanguageStore, useT } from '@/lib/i18n'
import { errorText } from '@/shared/error'
import { ROUTES } from '@/shared/routes'
import { toast } from '@/shared/toast'
import { useBack } from '@/shared/use-back'
import { Button, Chip, EmptyState, Field, FormScreen, ListRow, RadioGroup, Screen, SectionHeader, Skeleton } from '@/ui'
import { useDecision } from '../hooks/use-decision'
import { SuspensionReasonSheet } from './suspension-reason-sheet'

const CARD = 'overflow-hidden rounded-jo-lg bg-jo-surface'

type DecisionProps = { file: StaffPlayerScreen; name: string; back: () => void }

/** Attend le dossier, puis monte la décision si le serveur la permet encore ; sinon, retour au dossier. `premium` : ouverte depuis la page Premium. */
function PlayerDecision({ title, action, premium = false, children }: { title: string; action: StaffPlayerAction; premium?: boolean; children: (props: DecisionProps) => ReactNode }) {
  const t = useT()
  const { userId = '' } = useParams()
  const back = useBack(premium ? ROUTES.moderationPlayerPast(userId, 'premium') : ROUTES.moderationPlayer(userId))
  const { data, isError, error, isRefetching, refetch } = useStaffPlayerScreen(userId)
  if (data) return <Opened file={data} action={action} back={back} render={children} />
  return (
    <Screen title={title} back={t(premium ? 'premium.title' : 'moderation.file')} onBack={back}>
      {isError ? (
        <EmptyState
          className="flex-1"
          icon={WarningCircleIcon}
          title={t('moderation.fileError')}
          description={errorText(error)}
          action={
            <Button loading={isRefetching} onClick={() => void refetch()}>
              {t('common.retry')}
            </Button>
          }
        />
      ) : (
        <div className="grid gap-6 px-4 pt-2 pb-8" aria-label={t('common.loading')}>
          <Skeleton shape="row" />
          <Skeleton shape="card" />
        </div>
      )}
    </Screen>
  )
}

/** Le dossier tel qu'il était à l'ouverture : la décision prise le fait relire avant que l'écran ne parte. */
function Opened({ file, action, back, render }: { file: StaffPlayerScreen; action: StaffPlayerAction; back: () => void; render: (props: DecisionProps) => ReactNode }) {
  const t = useT()
  const [opened] = useState(file)
  if (!opened.actions.includes(action)) return <Navigate to={ROUTES.moderationPlayer(opened.account.userId)} replace />
  return render({ file: opened, name: staffPlayerName(opened.account.status, opened.profile?.player.pseudonym, t), back })
}

function NoteField({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const t = useT()
  return (
    <Field
      label={t('moderation.staffNote')}
      placeholder={t('moderation.staffNotePlaceholder')}
      multiline
      value={value}
      maxLength={MAX_STAFF_NOTE}
      counter={`${value.length} / ${MAX_STAFF_NOTE}`}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

/** Suspendre un joueur (`moderation.md` § 5) : motif et durée obligatoires, sans défaut. */
export function SuspendPlayerPage() {
  const t = useT()
  return (
    <PlayerDecision title={t('moderation.suspend')} action="SUSPEND">
      {(props) => <Suspension {...props} />}
    </PlayerDecision>
  )
}

function Suspension({ file, name, back }: DecisionProps) {
  const t = useT()
  const { account, openReports } = file
  const suspendPlayer = useSuspendPlayer(account.userId)
  const { pending, decide } = useDecision('moderation.playerSuspendError')
  const [choosing, setChoosing] = useState(false)
  const { control, formState, handleSubmit } = useForm<SuspendPlayerInput, unknown, SuspendPlayerValues>({
    resolver: zodResolver(suspendPlayerSchema),
    mode: 'onChange',
    defaultValues: { note: '', closeReports: openReports > 0 },
  })
  const submit = handleSubmit((values) =>
    decide(
      () => suspendPlayer(values),
      ({ reportsLeft }) => {
        toast.success(t('moderation.playerSuspendDone'))
        if (reportsLeft) toast.error(t('moderation.playerSuspendReportsLeft'))
        back()
      },
    ),
  )
  return (
    <Controller
      control={control}
      name="reason"
      render={({ field: reason }) => (
        <FormScreen
          title={t('moderation.suspend')}
          subtitle={name}
          back={t('moderation.file')}
          onBack={back}
          footer={
            <Button full size="L" variant="tinted" tone="destructive" disabled={!formState.isValid} loading={pending} onClick={() => void submit()}>
              {t('moderation.suspendPlayer')}
            </Button>
          }
          overlay={
            <SuspensionReasonSheet
              open={choosing}
              onClose={() => setChoosing(false)}
              value={reason.value}
              onChange={(value) => {
                reason.onChange(value)
                setChoosing(false)
              }}
            />
          }
        >
          <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t('moderation.suspendPlayerText')}</p>
          <div className={CARD}>
            <ListRow
              label={t('moderation.reason')}
              value={reason.value ? suspensionReasonLabel(reason.value, t) : t('moderation.choose')}
              control="chevron"
              onClick={() => setChoosing(true)}
              last
            />
          </div>
          <section className="grid gap-3">
            <SectionHeader title={t('moderation.duration')} />
            <Controller
              control={control}
              name="duration"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {SUSPENSION_DURATIONS.map(({ value, label }) => (
                    <Chip key={value} selected={field.value === value} onClick={() => field.onChange(value)}>
                      {t(label)}
                    </Chip>
                  ))}
                </div>
              )}
            />
          </section>
          <Controller control={control} name="note" render={({ field }) => <NoteField value={field.value} onChange={field.onChange} />} />
          {openReports > 0 && (
            <Controller
              control={control}
              name="closeReports"
              render={({ field }) => (
                <div className={CARD}>
                  <ListRow
                    label={t(openReports > 1 ? 'moderation.suspendCloseMany' : 'moderation.suspendCloseOne', { count: openReports })}
                    sub={t('moderation.suspendCloseText')}
                    control="toggle"
                    on={field.value}
                    onToggle={field.onChange}
                    last
                  />
                </div>
              )}
            />
          )}
        </FormScreen>
      )}
    />
  )
}

/** Lever une suspension avant son terme. */
export function ReinstatePlayerPage() {
  const t = useT()
  return (
    <PlayerDecision title={t('moderation.reactivate')} action="REINSTATE">
      {(props) => <Reinstatement {...props} />}
    </PlayerDecision>
  )
}

function Reinstatement({ file, name, back }: DecisionProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const reinstatePlayer = useReinstatePlayer(file.account.userId)
  const { pending, decide } = useDecision('moderation.reactivateError')
  const { control, formState, handleSubmit } = useForm({ resolver: zodResolver(reinstatePlayerSchema), mode: 'onChange', defaultValues: { note: '' } })
  const submit = handleSubmit((values) =>
    decide(
      () => reinstatePlayer(values),
      () => {
        toast.success(t('moderation.reactivateDone'))
        back()
      },
    ),
  )
  return (
    <FormScreen
      title={t('moderation.reactivate')}
      subtitle={name}
      back={t('moderation.file')}
      onBack={back}
      footer={
        <Button full size="L" disabled={!formState.isValid} loading={pending} onClick={() => void submit()}>
          {t('moderation.reactivatePlayer')}
        </Button>
      }
    >
      {file.currentSuspension && <p className="jo-type-callout m-0 text-pretty text-jo-muted">{reinstatementText(file.currentSuspension, t, language)}</p>}
      <Controller control={control} name="note" render={({ field }) => <NoteField value={field.value} onChange={field.onChange} />} />
    </FormScreen>
  )
}

/** Clore un signalement (`threadId` et `reportId` dans l'adresse), ou tous ceux qui attendent, avec la même décision. */
export function CloseReportsPage() {
  const t = useT()
  return (
    <PlayerDecision title={t('moderation.close')} action="CLOSE_REPORTS">
      {(props) => <ReportsClosure {...props} />}
    </PlayerDecision>
  )
}

function ReportsClosure({ file, name, back }: DecisionProps) {
  const t = useT()
  const { threadId, reportId } = useParams()
  const fromReports = (useLocation().state as { from?: string } | null)?.from === 'reports'
  const one = threadId && reportId ? { threadId, reportId } : undefined
  const count = one ? 1 : file.openReports
  const closeReports = useClosePlayerReports(file.account.userId, one)
  const { pending, decide } = useDecision('moderation.closeReportsError')
  const { control, formState, handleSubmit } = useForm<ClosePlayerReportsInput, unknown, ClosePlayerReportsValues>({
    resolver: zodResolver(closePlayerReportsSchema),
    mode: 'onChange',
    defaultValues: { note: '' },
  })
  const submit = handleSubmit((values) =>
    decide(
      () => closeReports(values),
      () => {
        toast.success(t(count > 1 ? 'moderation.closeReportsDone' : 'moderation.closeReportDone', { count }))
        back()
      },
    ),
  )
  return (
    <FormScreen
      title={t('moderation.close')}
      subtitle={name}
      back={t(fromReports ? 'workshop.reports' : 'moderation.file')}
      onBack={back}
      footer={
        <Button full size="L" disabled={!formState.isValid} loading={pending} onClick={() => void submit()}>
          {t(count > 1 ? 'moderation.closeReports' : 'moderation.closeReport', { count })}
        </Button>
      }
    >
      <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t(count > 1 ? 'moderation.closeReportsText' : 'moderation.closeReportText')}</p>
      <Controller
        control={control}
        name="outcome"
        render={({ field }) => (
          <RadioGroup label={t('moderation.decision')} className={CARD}>
            {REPORT_OUTCOMES.map(({ value, label, hint }, index) => (
              <ListRow key={value} label={t(label)} sub={t(hint)} control="radio" on={field.value === value} onToggle={() => field.onChange(value)} last={index === REPORT_OUTCOMES.length - 1} />
            ))}
          </RadioGroup>
        )}
      />
      <Controller control={control} name="note" render={({ field }) => <NoteField value={field.value} onChange={field.onChange} />} />
    </FormScreen>
  )
}

/** Donner Premium à la main : une durée, sans défaut. */
export function GrantPremiumPage() {
  const t = useT()
  return (
    <PlayerDecision title={t('moderation.grantPremium')} action="GRANT_PREMIUM" premium>
      {(props) => <PremiumGrant {...props} />}
    </PlayerDecision>
  )
}

function PremiumGrant({ file, name, back }: DecisionProps) {
  const t = useT()
  const grantPremium = useGrantPremium(file.account.userId)
  const { pending, decide } = useDecision('moderation.grantPremiumError')
  const { control, formState, handleSubmit } = useForm<GrantPremiumInput, unknown, GrantPremiumValues>({ resolver: zodResolver(grantPremiumSchema), mode: 'onChange' })
  const submit = handleSubmit((values) =>
    decide(
      () => grantPremium(values),
      () => {
        toast.success(t('moderation.grantPremiumDone'))
        back()
      },
    ),
  )
  return (
    <FormScreen
      title={t('moderation.grantPremium')}
      subtitle={name}
      back={t('premium.title')}
      onBack={back}
      footer={
        <Button full size="L" disabled={!formState.isValid} loading={pending} onClick={() => void submit()}>
          {t('moderation.grantPremium')}
        </Button>
      }
    >
      <p className="jo-type-callout m-0 text-pretty text-jo-muted">{t(file.currentSuspension ? 'moderation.grantPremiumSuspendedText' : 'moderation.grantPremiumText')}</p>
      <section className="grid gap-3">
        <SectionHeader title={t('moderation.duration')} />
        <Controller
          control={control}
          name="duration"
          render={({ field }) => (
            <div className="flex flex-wrap gap-2">
              {PREMIUM_DURATIONS.map(({ value, label }) => (
                <Chip key={value} selected={field.value === value} onClick={() => field.onChange(value)}>
                  {t(label)}
                </Chip>
              ))}
            </div>
          )}
        />
      </section>
    </FormScreen>
  )
}

/** Retirer Premium avant son terme. */
export function RevokePremiumPage() {
  const t = useT()
  return (
    <PlayerDecision title={t('moderation.revokePremium')} action="REVOKE_PREMIUM" premium>
      {(props) => <PremiumRevocation {...props} />}
    </PlayerDecision>
  )
}

function PremiumRevocation({ file, name, back }: DecisionProps) {
  const t = useT()
  const language = useLanguageStore((state) => state.language)
  const revokePremium = useRevokePremium(file.account.userId)
  const { pending, decide } = useDecision('moderation.revokePremiumError')
  const { control, formState, handleSubmit } = useForm({ resolver: zodResolver(revokePremiumSchema), mode: 'onChange', defaultValues: { note: '' } })
  const submit = handleSubmit((values) =>
    decide(
      () => revokePremium(values),
      () => {
        toast.success(t('moderation.revokePremiumDone'))
        back()
      },
    ),
  )
  return (
    <FormScreen
      title={t('moderation.revokePremium')}
      subtitle={name}
      back={t('premium.title')}
      onBack={back}
      footer={
        <Button full size="L" variant="tinted" tone="destructive" disabled={!formState.isValid} loading={pending} onClick={() => void submit()}>
          {t('moderation.revokePremium')}
        </Button>
      }
    >
      {file.currentPremium && <p className="jo-type-callout m-0 text-pretty text-jo-muted">{premiumRevocationText(file.currentPremium, t, language)}</p>}
      <Controller control={control} name="note" render={({ field }) => <NoteField value={field.value} onChange={field.onChange} />} />
    </FormScreen>
  )
}
