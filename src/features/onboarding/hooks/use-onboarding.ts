import { useCommand } from '@joutio/client/core'
import { isApiError } from '@/lib/api'
import { abandonSignIn, acceptTerms, admit, completeBirthDate, endSession, loginWithCode, requestLoginCode, type WebSignIn } from '@/lib/session'

/** Connexion en attente inconnue ou expirée chez identity (15 min) : le parcours repasse à la connexion. */
const SIGN_IN_NOT_FOUND = 'urn:joutio:identity:signInNotFound'

/**
 * Suite d'une réponse d'identity : admise, l'autorisation PKCE prend le relais ; en attente, ses actions. Un compte
 * suspendu (`403`) termine la session avec sa fin et son motif ; une connexion expirée est abandonnée.
 */
async function proceed(signIn: () => Promise<WebSignIn>): Promise<void> {
  try {
    await admit(await signIn())
  } catch (error) {
    if (isApiError(error) && error.statusCode === 403) await endSession('suspended', error.suspendedUntil, error.suspensionReason)
    if (isApiError(error) && error.type === SIGN_IN_NOT_FOUND) abandonSignIn()
    throw error
  }
}

/** Envoi du code de connexion par e-mail (identity, hors BFF). */
export const useRequestLoginCode = () => useCommand<string, void>(requestLoginCode)

/** Connexion par code : la session s'ouvre, ou ses actions sont présentées. */
export const useLoginWithCode = () => useCommand<{ email: string; code: string }, void>(({ email, code }) => proceed(() => loginWithCode(email, code)))

/** Action date de naissance de la connexion en attente. */
export const useCompleteBirthDate = (signInId: string) =>
  useCommand<string, void>((birthDate) => proceed(() => completeBirthDate(signInId, birthDate)))

/** Action CGU de la connexion en attente, à la version présentée. */
export const useAcceptTerms = (signInId: string) => useCommand<string, void>((version) => proceed(() => acceptTerms(signInId, version)))
