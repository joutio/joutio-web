import { api } from '../api/api-client'
import { ENDPOINTS } from '../endpoints'
import { authorizeUrl, exchangeCode, pkceChallenge, randomToken, refreshTokens, TokenError } from './oauth'
import { registerSessionGateway } from './session-gateway'
import { claimsOf, selectUserId, useSessionStore, type SessionEndReason, type TokenSet } from './session-store'
import { readTokens, TOKEN_KEY, transient, writeTokens } from './token-storage'
import { returnTo } from './return-to'
import { resumeSignIn, type WebSignIn } from './sign-in'

/**
 * Moteur de session web : OIDC Authorization Code + PKCE auprès de `joutio-server` (client public `web`), sans
 * bibliothèque. Le renouvellement est piloté (échéance, retour d'onglet, retour réseau, `401`) et single-flight, y
 * compris entre onglets (`navigator.locks`) : la rotation des refresh tokens invaliderait le perdant. Un échec
 * transitoire ne ferme jamais la session ; un échec définitif la ferme avec une raison.
 */

const PKCE_KEY = 'joutio.pkce'
const listeners = new Set<() => void>()

function apply(tokens: TokenSet | null): void {
  writeTokens(tokens)
  useSessionStore.setState((state) => ({
    tokens,
    claims: tokens ? claimsOf(tokens) : null,
    status: tokens ? 'authenticated' : 'anonymous',
    // La raison de fin reste affichée jusqu'à la prochaine connexion.
    endReason: tokens ? null : state.endReason,
  }))
  listeners.forEach((listener) => listener())
}

const expired = (tokens: TokenSet, marginMs = 0) => tokens.expiresAt - Date.now() <= marginMs

export type RefreshResult =
  | { status: 'ok'; tokens: TokenSet }
  | { status: 'rejected' }
  | { status: 'actionsRequired' }
  | { status: 'unavailable' }

async function renewOnce(): Promise<RefreshResult> {
  // Un autre onglet a peut-être déjà renouvelé : on relit le stockage partagé.
  const stored = readTokens()
  const current = useSessionStore.getState().tokens
  if (stored && !expired(stored, 30_000) && stored.accessToken !== current?.accessToken) {
    apply(stored)
    return { status: 'ok', tokens: stored }
  }
  const source = stored ?? current
  if (!source) return { status: 'rejected' }
  try {
    const tokens = await refreshTokens(source)
    apply(tokens)
    return { status: 'ok', tokens }
  } catch (error) {
    if (!(error instanceof TokenError)) return { status: 'unavailable' }
    if (error.actionsRequired) return { status: 'actionsRequired' }
    return error.definitive ? { status: 'rejected' } : { status: 'unavailable' }
  }
}

let inFlight: Promise<RefreshResult> | null = null

/** Renouvellement unique : les appels concurrents partagent la même promesse. Ne ferme jamais la session. */
export function refreshSession(): Promise<RefreshResult> {
  inFlight ??= (navigator.locks?.request ? navigator.locks.request('joutio-session-refresh', renewOnce) : renewOnce()).finally(() => {
    inFlight = null
  })
  return inFlight
}

/**
 * Pour les déclencheurs automatiques : un échec définitif ferme la session (`expired`), des actions demandées par
 * identity reprennent la connexion (`resumeSession`), un échec transitoire est ignoré.
 */
export async function refreshSessionOrEnd(): Promise<TokenSet | null> {
  const result = await refreshSession()
  if (result.status === 'rejected') await endSession('expired')
  if (result.status === 'actionsRequired') await resumeSession()
  return result.status === 'ok' ? result.tokens : null
}

/**
 * Identity refuse un nouveau jeton tant que des actions restent (CGU changées en cours de session) : la session locale
 * se ferme et la connexion reprend sur sa session interactive (`resume`), sans nouveau code. Sans session interactive
 * utilisable, la session est expirée.
 */
async function resumeSession(): Promise<void> {
  clearSession()
  try {
    await admit(await resumeSignIn())
  } catch {
    await endSession('expired')
  }
}

/**
 * Suite d'une connexion chez identity : admise, l'autorisation PKCE prend le relais (la page quitte l'app) ; en
 * attente, le parcours d'entrée présente ses actions, une à la fois.
 */
export async function admit(signIn: WebSignIn): Promise<void> {
  if (signIn.status === 'GRANTED') {
    // La dernière action reste affichée, en attente, jusqu'au départ : sans elle, un invité devenu joueur quitterait la page de son côté.
    window.addEventListener('pagehide', abandonSignIn, { once: true })
    return loginRedirect()
  }
  if (!signIn.signInId) throw new Error('Connexion en attente sans identifiant')
  useSessionStore.setState({ pendingSignIn: { signInId: signIn.signInId, actions: signIn.actions, termsVersion: signIn.termsVersion } })
}

/** Abandon d'une connexion en attente (expirée chez identity) : le parcours d'entrée repasse à la connexion. */
export function abandonSignIn(): void {
  useSessionStore.setState({ pendingSignIn: null })
}

/** Purge locale : jetons et statut anonyme (le cache des requêtes se vide avec la session, `app/app.tsx`). */
export function clearSession(): void {
  apply(null)
}

/** Fin de session subie, avec sa raison. */
export async function endSession(reason: SessionEndReason, suspendedUntil?: string, suspensionReason?: string): Promise<void> {
  useSessionStore.setState({ endReason: reason, suspendedUntil: suspendedUntil ?? null, suspensionReason: suspensionReason ?? null })
  clearSession()
  return Promise.resolve()
}

/** Le joueur a pris connaissance de la fin de session : le parcours d'entrée repasse à la connexion. */
export function dismissEndReason(): void {
  useSessionStore.setState({ endReason: null, suspendedUntil: null, suspensionReason: null })
}

/** Restaure la session au démarrage ; renouvelle si l'access token est expiré. */
export async function initSession(): Promise<void> {
  const tokens = readTokens()
  if (!tokens) return apply(null)
  if (!expired(tokens)) return apply(tokens)
  apply(tokens)
  // Transitoire : on garde la session, le prochain déclencheur rejouera le renouvellement.
  await refreshSessionOrEnd()
}

/** Lance l'autorisation PKCE (après une connexion par code ou un retour de connexion sociale). */
export async function loginRedirect(target?: string): Promise<void> {
  if (target) returnTo.remember(target)
  const verifier = randomToken(48)
  const state = randomToken(16)
  transient.write(PKCE_KEY, JSON.stringify({ verifier, state }))
  window.location.assign(authorizeUrl({ state, challenge: await pkceChallenge(verifier) }))
}

/** Écrans d'une partie : ils n'existent que pour ses joueurs. */
const OF_ITS_PLAYERS = /^\/(games|rooms)\//

/**
 * Retour sur `/callback` : vérifie l'état, échange le code, ouvre la session. Rend la cible de retour, ou l'Accueil quand elle
 * appartient à l'invité que le joueur était et que son adresse a ouvert un autre compte.
 */
export async function completeLogin(search: string): Promise<string> {
  const params = new URLSearchParams(search)
  const error = params.get('error')
  if (error) throw new Error(params.get('error_description') ?? error)
  const raw = transient.read(PKCE_KEY)
  transient.write(PKCE_KEY, null)
  const pending = raw ? (JSON.parse(raw) as { verifier: string; state: string }) : null
  const code = params.get('code')
  if (!pending || !code || params.get('state') !== pending.state) throw new Error('Retour de connexion invalide')
  const previous = selectUserId(useSessionStore.getState())
  apply(await exchangeCode(code, pending.verifier))
  const target = returnTo.consume()
  const otherAccount = previous !== null && previous !== selectUserId(useSessionStore.getState())
  return otherAccount && OF_ITS_PLAYERS.test(target) ? '/' : target
}

/**
 * Connexion sociale : navigation complète vers identity, retour sur `/welcome?social=success` (admise), ou
 * `/welcome?signInId=…` quand des actions restent.
 */
export function startSocialLogin(provider: 'google' | 'facebook', target?: string): void {
  if (target) returnTo.remember(target)
  window.location.assign(provider === 'google' ? ENDPOINTS.auth.startGoogleLogin : ENDPOINTS.auth.startFacebookLogin)
}

/** Révoque l'autorisation côté identity, sans purger ; une identity muette n'empêche pas la suite. */
export async function revokeSession(): Promise<void> {
  const refreshToken = useSessionStore.getState().tokens?.refreshToken
  try {
    await api.post<void>(ENDPOINTS.auth.logout, refreshToken ? { refreshToken } : {}, { anonymous: true, credentials: 'include' })
  } catch {
    // Session déjà close côté serveur : la purge locale suffit.
  }
}

// Multi-onglets : rotation ou déconnexion dans un autre onglet.
window.addEventListener('storage', (event) => {
  if (event.key !== TOKEN_KEY) return
  const tokens = readTokens()
  if (tokens?.accessToken !== useSessionStore.getState().tokens?.accessToken) {
    useSessionStore.setState({ tokens, claims: tokens ? claimsOf(tokens) : null, status: tokens ? 'authenticated' : 'anonymous' })
    listeners.forEach((listener) => listener())
  }
})

registerSessionGateway({
  getAccessToken: () => useSessionStore.getState().tokens?.accessToken ?? null,
  refresh: async () => (await refreshSessionOrEnd())?.accessToken ?? null,
  end: endSession,
  subscribe: (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
})
