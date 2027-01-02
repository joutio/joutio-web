import { GUEST_REASONS, loginSchema, type GuestReason } from '@joutio/client/account'
import { config } from '@/lib/config'
import { useT } from '@/lib/i18n'
import { Button, Field, Logo, Notice, Screen, SocialButton } from '@/ui'
import { usePlayAsGuest, useRequestLoginCode, useSocialLogin } from '../hooks/use-onboarding'
import { useOnboardingStore } from '../onboarding-store'
import { errorText, toastError } from '@/shared/error'

export type LoginStepProps = {
  /** Un invité : pourquoi il arrive ici, et le retour vers l'écran d'où il vient. */
  guest?: { reason: GuestReason; onBack: () => void }
}

/**
 * La seule page où l'on se connecte et où l'on crée son compte : Google, Facebook, ou code reçu par e-mail, sans mot de passe. Une adresse
 * inconnue crée le compte, une adresse connue l'ouvre. À l'entrée, on peut aussi jouer sans compte.
 */
export function LoginStep({ guest }: LoginStepProps) {
  const t = useT()
  const email = useOnboardingStore((state) => state.email)
  const setEmail = useOnboardingStore((state) => state.setEmail)
  const go = useOnboardingStore((state) => state.go)
  const request = useRequestLoginCode()
  const social = useSocialLogin()
  const play = usePlayAsGuest()
  const valid = loginSchema.safeParse({ email }).success
  // Le bouton pressé reste en attente jusqu'au changement d'écran, les autres sont désactivés.
  const signing = social.isPending || social.isSuccess
  const entering = play.isPending || play.isSuccess
  const leaving = signing || entering
  const blocked = (provider: 'google' | 'facebook') => entering || sending || (signing && social.variables !== provider)
  const sending = request.isPending || request.isSuccess

  const submit = () => {
    if (!valid || sending || leaving) return
    const address = email.trim()
    setEmail(address)
    request.mutate(address, { onSuccess: () => go('code') })
  }

  const signIn = (provider: 'google' | 'facebook') => social.mutate(provider, { onError: (error) => toastError(error, t('callback.error')) })

  return (
    <Screen back={guest && t('topic.back')} onBack={guest?.onBack}>
      <div className="flex min-h-full flex-col gap-6 px-6 pt-8 pb-6">
        <Logo variant="lockup" size={32} className="self-start" />
        <div className="grid flex-1 content-center gap-2">
          <h1 className="jo-type-large-title m-0 whitespace-pre-line">{t(guest ? GUEST_REASONS[guest.reason].title : 'onboarding.login.title')}</h1>
          <p className="jo-type-body m-0 text-pretty text-jo-muted">{t(guest ? GUEST_REASONS[guest.reason].text : 'onboarding.login.subtitle')}</p>
        </div>
        <form
          className="grid gap-2"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <SocialButton provider="google" loading={signing && social.variables === 'google'} disabled={blocked('google')} onClick={() => signIn('google')} />
          <SocialButton provider="facebook" loading={signing && social.variables === 'facebook'} disabled={blocked('facebook')} onClick={() => signIn('facebook')} />
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 py-2">
            <span className="h-px bg-jo-border" />
            <span className="jo-type-caption text-jo-muted">{t('onboarding.login.or')}</span>
            <span className="h-px bg-jo-border" />
          </div>
          <Field
            aria-label={t('onboarding.login.email')}
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder={t('onboarding.login.emailPlaceholder')}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (request.isError) request.reset()
            }}
          />
          {request.isError && <Notice tone="error" title={t('onboarding.login.sendError')} message={errorText(request.error)} />}
          <Button type="submit" full disabled={!valid || leaving} loading={sending}>
            {t('onboarding.login.sendCode')}
          </Button>
          {!guest && (
            <Button full variant="plain" tone="neutral" disabled={signing || sending} loading={entering} onClick={() => play.mutate(undefined, { onError: (error) => toastError(error, t('guest.playError')) })}>
              {t('guest.play')}
            </Button>
          )}
        </form>
        <p className="jo-type-caption m-0 text-center text-pretty text-jo-muted">
          {t('onboarding.login.legalBefore')}
          <a href={`${config.siteUrl}/terms`} target="_blank" rel="noreferrer" className="jo-focus rounded-jo-xs underline">
            {t('onboarding.login.terms')}
          </a>
          {t('onboarding.login.legalBetween')}
          <a href={`${config.siteUrl}/privacy`} target="_blank" rel="noreferrer" className="jo-focus rounded-jo-xs underline">
            {t('onboarding.login.privacy')}
          </a>
          .
        </p>
      </div>
    </Screen>
  )
}
