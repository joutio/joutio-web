import { zodResolver } from '@hookform/resolvers/zod'
import { OTP_LENGTH, otpSchema, useDeleteAccount, useRequestDeletionCode, useSettingsScreen } from '@joutio/client/account'
import { useProfileScreen, useTitlesScreen } from '@joutio/client/player'
import { CheckCircleIcon, WarningIcon } from '@phosphor-icons/react'
import { useEffect, useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { formatNumber } from '@/features/topic'
import { useLanguageStore, useT } from '@/lib/i18n'
import { clearSession } from '@/lib/session'
import { ROUTES } from '@/shared/routes'
import { tierOf } from '@/shared/tier'
import { Button, CodeInput, EmptyState, MobileTopBar, Notice, Screen, tokens } from '@/ui'
import { errorText } from '@/shared/error'

/**
 * Supprimer mon compte (`reglages.md` § 3, lab `supprimer-compte.tsx`) : ce que le joueur perd, puis le code reçu par
 * e-mail (envoyé à l'ouverture, « Renvoyer le code »). « Supprimer définitivement » s'active au 6e chiffre ; la
 * confirmation ramène à la connexion. Sans bottom nav.
 */
export function DeleteAccountPage() {
  const t = useT()
  const navigate = useNavigate()
  const language = useLanguageStore((state) => state.language)
  const email = useSettingsScreen().data?.email
  const profile = useProfileScreen().data
  const titles = useTitlesScreen({}).data?.pages[0]?.titles.totalElements ?? 0
  const request = useRequestDeletionCode()
  const remove = useDeleteAccount()
  const form = useForm({ resolver: zodResolver(otpSchema), mode: 'onChange', defaultValues: { code: '' } })
  const requested = useRef(false)
  const back = () => (window.history.state?.idx > 0 ? void navigate(-1) : void navigate(ROUTES.settings, { replace: true }))

  // Un seul code à l'ouverture (y compris en double rendu de développement) ; « Renvoyer le code » en redemande un.
  const { mutate: requestCode } = request
  useEffect(() => {
    if (requested.current) return
    requested.current = true
    requestCode()
  }, [requestCode])

  const rating = profile?.rating ?? null
  const rank = rating !== null ? t('deletion.rank', { tier: tokens.tier[tierOf(rating)].label, rating: formatNumber(rating, language) }) : ''
  const summary = t('deletion.summary', { rank, badges: profile?.badges.earnedCount ?? 0, titles })

  if (remove.isSuccess)
    return (
      <Screen>
        <EmptyState
          className="pt-24"
          icon={CheckCircleIcon}
          title={t('deletion.done')}
          description={t('deletion.doneText')}
          action={<Button onClick={() => clearSession()}>{t('deletion.finish')}</Button>}
        />
      </Screen>
    )

  return (
    <Screen header={<MobileTopBar variant="inline" back={t('profile.settings')} title={t('deletion.title')} onBack={back} />}>
      <div className="flex min-h-full flex-col gap-6 px-4 pt-4 pb-4">
        <Notice tone="error" title={t('deletion.warning')} message={summary} icon={WarningIcon} />
        <div className="jo-type-callout grid gap-3 text-pretty text-jo-muted">
          <p className="m-0">{t('deletion.games')}</p>
          <p className="m-0">{t('deletion.premium')}</p>
        </div>
        <div className="grid gap-2">
          <span className="jo-type-callout font-semibold">{request.isError ? errorText(request.error) : t('deletion.codeSent', { email: email ?? '' })}</span>
          <Controller
            control={form.control}
            name="code"
            render={({ field }) => <CodeInput autoFocus value={field.value} length={OTP_LENGTH} error={remove.isError} label={t('deletion.codeLabel')} onChange={field.onChange} />}
          />
          {remove.isError && <span className="jo-type-caption text-jo-wrong">{errorText(remove.error)}</span>}
          <Button variant="plain" size="S" className="justify-self-start" loading={request.isPending} onClick={() => request.mutate()}>
            {t('deletion.resend')}
          </Button>
        </div>
        <div className="mt-auto grid gap-2">
          <Button full variant="filled" tone="destructive" disabled={!form.formState.isValid} loading={remove.isPending} onClick={() => void form.handleSubmit(({ code }) => remove.mutate({ body: { code } }))()}>
            {t('deletion.confirm')}
          </Button>
          <Button full variant="plain" tone="neutral" onClick={back}>
            {t('deletion.keep')}
          </Button>
        </div>
      </div>
    </Screen>
  )
}
