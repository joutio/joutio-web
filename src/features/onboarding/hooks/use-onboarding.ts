import { useCommand } from '@joutio/client/core'
import { useEffect } from 'react'
import { isApiError } from '@/lib/api'
import {
  abandonSignIn,
  acceptTerms,
  admit,
  completeBirthDate,
  endSession,
  keepGuest,
  loginWithCode,
  requestLoginCode,
  selectRefreshToken,
  startGuest,
  startSocialLogin,
  useSessionStore,
  type WebSignIn,
} from '@/lib/session'

/** Connexion en attente inconnue ou expirée chez identity (15 min) : le parcours repasse à la connexion. */
const SIGN_IN_NOT_FOUND = 'urn:joutio:identity:signInNotFound'

type SocialProvider = 'google' | 'facebook'

/**
 * Une connexion chez identity. Sa suite attend la durée minimale, encore en attente : admise, l'autorisation PKCE prend
 * le relais ; en attente, ses actions. Un compte suspendu (`403`) termine la session avec sa fin et son motif ; une
 * connexion expirée est abandonnée.
 */
function useSignInCommand<Variables>(signIn: (variables: Variables) => Promise<WebSignIn>) {
  return useCommand<Variables, WebSignIn>(signIn, {
    onSuccess: admit,
    onError: (error) => {
      if (isApiError(error) && error.statusCode === 403) void endSession('suspended', error.suspendedUntil, error.suspensionReason)
      if (isApiError(error) && error.type === SIGN_IN_NOT_FOUND) abandonSignIn()
    },
  })
}

/** Seul un invité se connecte avec une session ouverte : elle le désigne, son compte gardera ses parties. */
const guestToken = () => selectRefreshToken(useSessionStore.getState())

/** Jouer sans compte : la session d'un invité s'ouvre comme une connexion. */
export const usePlayAsGuest = () => useSignInCommand<void>(startGuest)

/** Envoi du code de connexion par e-mail (identity, hors du contrat de la lib). */
export const useRequestLoginCode = () => useCommand<string, void>(requestLoginCode)

/** Connexion sociale : la page quitte l'app après la durée minimale. Le retour par le navigateur repart à neuf. */
export function useSocialLogin() {
  const login = useCommand<SocialProvider, SocialProvider>(
    async (provider) => {
      const token = guestToken()
      if (token) await keepGuest(token)
      return provider
    },
    { onSuccess: (provider) => startSocialLogin(provider) },
  )
  const { reset } = login
  useEffect(() => {
    // Page restaurée depuis le cache avant/arrière : le bouton ne reste pas en attente.
    const restored = (event: PageTransitionEvent) => event.persisted && reset()
    window.addEventListener('pageshow', restored)
    return () => window.removeEventListener('pageshow', restored)
  }, [reset])
  return login
}

/** Connexion par code : la session s'ouvre, ou ses actions sont présentées. */
export const useLoginWithCode = () => useSignInCommand<{ email: string; code: string }>(({ email, code }) => loginWithCode(email, code, guestToken()))

/** Action date de naissance de la connexion en attente. */
export const useCompleteBirthDate = (signInId: string) => useSignInCommand<string>((birthDate) => completeBirthDate(signInId, birthDate))

/** Action CGU de la connexion en attente, à la version présentée. */
export const useAcceptTerms = (signInId: string) => useSignInCommand<string>((version) => acceptTerms(signInId, version))
