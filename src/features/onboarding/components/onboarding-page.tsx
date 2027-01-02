import { guestReasonOf, useSessionScreen, type GuestReason } from '@joutio/client/account'
import { useEffect, useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  admit,
  dismissEndReason,
  loginRedirect,
  readSignIn,
  returnTo,
  selectEndReason,
  selectPendingSignIn,
  selectStatus,
  useSessionStore,
  type PendingSignIn,
} from '@/lib/session'
import { BootError } from '@/shared/boot-error'
import { LoadingScreen } from '@/shared/loading-screen'
import { ROUTES } from '@/shared/routes'
import { useBack } from '@/shared/use-back'
import { useOnboardingStore } from '../onboarding-store'
import { BirthDateStep } from './birth-date-step'
import { CodeStep } from './code-step'
import { LoginStep } from './login-step'
import { SessionEnded } from './session-ended'
import { TermsStep } from './terms-step'

/**
 * Parcours d'entrée (`/welcome`, `specs/screens/onboarding.md`, sans splash sur le web). Sans session : fin de session
 * subie, puis Connexion et Code, puis les actions qu'identity demande avant d'ouvrir la session (date de naissance,
 * CGU). Avec session : la page demandée avant la connexion, sinon l'Accueil ; un invité, lui, vient y créer son compte
 * (`?reason=` : ce qu'il voulait faire).
 *
 * Retour de connexion sociale : `?social=success` (admise : on enchaîne le PKCE), avec `&signInId=` quand des actions
 * restent. Les outils techniques (console, Grafana…) ont leur propre page de connexion sur identity.
 */
export function OnboardingPage() {
  const [params] = useSearchParams()
  const status = useSessionStore(selectStatus)
  const endReason = useSessionStore(selectEndReason)
  const pending = useSessionStore(selectPendingSignIn)
  const suspendedUntil = useSessionStore((state) => state.suspendedUntil)
  const suspensionReason = useSessionStore((state) => state.suspensionReason)
  const step = useOnboardingStore((state) => state.step)
  const go = useOnboardingStore((state) => state.go)
  const social = useSocialReturn(params.get('social') === 'success', params.get('signInId'))

  if (status === 'loading' || social) return <LoadingScreen />
  if (pending) return <SignInActions pending={pending} />
  if (status === 'authenticated') return <Opened reason={guestReasonOf(params.get('reason'))} />
  if (endReason) {
    return (
      <SessionEnded
        reason={endReason}
        suspendedUntil={suspendedUntil}
        suspensionReason={suspensionReason}
        onLogin={() => {
          dismissEndReason()
          go('login')
        }}
      />
    )
  }
  return step === 'code' ? <CodeStep /> : <LoginStep />
}

/**
 * Retour de connexion sociale, traité une fois : admise, l'autorisation PKCE ; en attente, la connexion est relue
 * pour présenter ses actions (une relecture qui échoue renvoie à la connexion). Vrai tant que le retour est en cours.
 */
function useSocialReturn(success: boolean, signInId: string | null): boolean {
  const navigate = useNavigate()
  const handled = useRef(false)
  useEffect(() => {
    if (!success || handled.current) return
    handled.current = true
    if (!signInId) {
      void loginRedirect()
      return
    }
    readSignIn(signInId)
      .then(admit)
      .catch(() => undefined)
      .finally(() => void navigate('/welcome', { replace: true }))
  }, [success, signInId, navigate])
  return success
}

/** Connexion en attente : les actions qu'identity demande, une à la fois, dans son ordre. La dernière ouvre la session. */
function SignInActions({ pending }: { pending: PendingSignIn }) {
  const [action] = pending.actions
  if (action === 'TERMS' && pending.termsVersion) return <TermsStep signInId={pending.signInId} version={pending.termsVersion} />
  return <BirthDateStep signInId={pending.signInId} />
}

/** Session ouverte : un invité crée son compte, un joueur inscrit n'a rien à faire ici. */
function Opened({ reason }: { reason: GuestReason }) {
  const session = useSessionScreen()
  if (!session.data) return session.isError ? <BootError error={session.error} onRetry={() => void session.refetch()} retrying={session.isFetching} /> : <LoadingScreen />
  return session.data.guest ? <GuestAccount reason={reason} /> : <Leave />
}

/** La page du compte d'un invité, ouverte par-dessus l'écran d'où il vient ; partie, elle reprend à la connexion. */
function GuestAccount({ reason }: { reason: GuestReason }) {
  const back = useBack(ROUTES.home)
  const step = useOnboardingStore((state) => state.step)
  const go = useOnboardingStore((state) => state.go)
  useEffect(() => () => go('login'), [go])
  return step === 'code' ? <CodeStep /> : <LoginStep guest={{ reason, onBack: back }} />
}

/** La page demandée avant la connexion, sinon l'Accueil. */
function Leave() {
  const navigate = useNavigate()
  const left = useRef(false)
  useEffect(() => {
    if (left.current) return
    left.current = true
    void navigate(returnTo.consume(), { replace: true })
  }, [navigate])
  return <LoadingScreen />
}
