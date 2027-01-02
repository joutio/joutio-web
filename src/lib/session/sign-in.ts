import { api } from '../api/api-client'
import { ENDPOINTS } from '../endpoints'

/** Action qu'identity demande avant d'admettre le joueur ([compte](docs/api/compte.md#connexion)). */
export type SignInAction = 'BIRTH_DATE' | 'TERMS'

/**
 * Connexion web d'identity (`WebSignInResponse`) : `GRANTED` ouvre la session interactive (cookie `AUTH_TX`), que
 * l'autorisation PKCE échange ensuite contre des jetons ; `ACTIONS_REQUIRED` porte la connexion en attente
 * (`signInId`, 15 min) et ce qu'il reste à faire.
 */
export interface WebSignIn {
  status: 'GRANTED' | 'ACTIONS_REQUIRED'
  userId: string
  /** Absente d'un invité. */
  email: string | null
  signInId: string | null
  actions: SignInAction[]
  termsVersion: string | null
}

/** Connexion en attente, présentée par le parcours d'entrée : une action à la fois, dans l'ordre d'identity. */
export interface PendingSignIn {
  signInId: string
  actions: SignInAction[]
  termsVersion: string | null
}

const identity = { anonymous: true, credentials: 'include' } as const

/** Connexion par code (étape 1) : identity répond toujours `202` (anti-énumération). */
export const requestLoginCode = (email: string) => api.post<void>(ENDPOINTS.auth.requestLoginCode, { email: email.trim() }, identity)

/** Connexion par code (étape 2). `guestToken` : l'invité devient ce compte si l'adresse est inconnue. */
export const loginWithCode = (email: string, code: string, guestToken: string | null) =>
  api.post<WebSignIn>(ENDPOINTS.auth.loginWithCode, { email: email.trim(), code: code.trim(), guestToken }, identity)

/** Jouer sans compte : un invité, admis aussitôt. */
export const startGuest = () => api.post<WebSignIn>(ENDPOINTS.auth.guests, undefined, identity)

/** Avant une connexion sociale : identity retient l'invité le temps de l'aller-retour. */
export const keepGuest = (guestToken: string) => api.post<void>(ENDPOINTS.auth.guestRegistration, { guestToken }, identity)

/** Relit une connexion en attente (retour de connexion sociale avec `?signInId=`). */
export const readSignIn = (signInId: string) => api.get<WebSignIn>(ENDPOINTS.auth.signIn(signInId), identity)

/** Accomplit l'action date de naissance d'une connexion en attente. */
export const completeBirthDate = (signInId: string, birthDate: string) =>
  api.put<WebSignIn>(`${ENDPOINTS.auth.signIn(signInId)}/birth-date`, { birthDate }, identity)

/** Accomplit l'action CGU d'une connexion en attente, à la version qu'elle présente. */
export const acceptTerms = (signInId: string, version: string) =>
  api.put<WebSignIn>(`${ENDPOINTS.auth.signIn(signInId)}/terms`, { version }, identity)

/** Reprend la session interactive quand le renouvellement est refusé en `interaction_required` (CGU changées). */
export const resumeSignIn = () => api.post<WebSignIn>(ENDPOINTS.auth.resume, undefined, identity)
