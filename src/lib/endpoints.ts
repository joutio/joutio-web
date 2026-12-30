import { config } from './config'

/**
 * Endpoints utilisés par la plomberie. Les données passent par le serveur (`/api/**`, chemins relatifs) ; seuls
 * l'authentification (`/api/auth/web/**`) et le protocole OIDC (`/oauth2/**`) visent `identity.joutio.com` (absolus).
 * Les endpoints métier s'ajoutent dans le `lib/` de chaque feature, écran par écran.
 */
export const ENDPOINTS = {
  auth: {
    requestLoginCode: `${config.oidcAuthority}/api/auth/web/request-login-code`,
    loginWithCode: `${config.oidcAuthority}/api/auth/web/login-with-code`,
    signIn: (signInId: string) => `${config.oidcAuthority}/api/auth/web/sign-ins/${encodeURIComponent(signInId)}`,
    resume: `${config.oidcAuthority}/api/auth/web/resume`,
    startGoogleLogin: `${config.oidcAuthority}/api/auth/web/start-google-login`,
    startFacebookLogin: `${config.oidcAuthority}/api/auth/web/start-facebook-login`,
    logout: `${config.oidcAuthority}/api/auth/web/logout`,
  },
  oidc: {
    authorize: `${config.oidcAuthority}/oauth2/authorize`,
    token: `${config.oidcAuthority}/oauth2/token`,
  },
  telemetry: {
    clientErrors: '/api/telemetry/client-errors',
  },
} as const
