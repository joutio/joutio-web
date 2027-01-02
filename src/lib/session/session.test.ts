import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { returnTo } from './return-to'
import { admit, completeLogin, refreshSession, refreshSessionOrEnd } from './session'
import { useSessionStore, type TokenSet } from './session-store'
import { TOKEN_KEY, writeTokens } from './token-storage'

const jwt = (payload: object) => `h.${btoa(JSON.stringify(payload))}.s`
const expiredTokens: TokenSet = { accessToken: jwt({ sub: 'u1' }), refreshToken: 'r1', idToken: null, expiresAt: Date.now() - 1000 }

const ok = () =>
  new Response(JSON.stringify({ access_token: jwt({ user_id: 'u1', roles: ['USER'] }), refresh_token: 'r2', expires_in: 300 }), { status: 200 })

beforeEach(() => {
  localStorage.clear()
  writeTokens(expiredTokens)
  useSessionStore.setState({ status: 'authenticated', tokens: expiredTokens, claims: null, endReason: null })
})
afterEach(() => vi.unstubAllGlobals())

describe('renouvellement de session', () => {
  it('est single-flight : un seul appel au point de jeton', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok())
    vi.stubGlobal('fetch', fetchMock)
    const [a, b] = await Promise.all([refreshSession(), refreshSession()])
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(a).toBe(b)
    expect(a.status).toBe('ok')
    expect(useSessionStore.getState().claims).toEqual({ userId: 'u1', email: null, roles: ['ROLE_USER'] })
    expect(JSON.parse(localStorage.getItem(TOKEN_KEY)!).refreshToken).toBe('r2')
  })

  it('garde la session sur un échec transitoire', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })))
    await expect(refreshSessionOrEnd()).resolves.toBeNull()
    expect(useSessionStore.getState().status).toBe('authenticated')
    expect(localStorage.getItem(TOKEN_KEY)).not.toBeNull()
  })

  it('ferme la session sur un refresh token refusé', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: 'invalid_grant' }), { status: 400 })))
    await expect(refreshSessionOrEnd()).resolves.toBeNull()
    expect(useSessionStore.getState()).toMatchObject({ status: 'anonymous', endReason: 'expired', tokens: null })
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull()
  })
})

describe('retour de connexion', () => {
  const comeBack = async (userId: string, target: string) => {
    const { transient } = await import('./token-storage')
    transient.write('joutio.pkce', JSON.stringify({ verifier: 'v', state: 's' }))
    returnTo.remember(target)
    useSessionStore.setState({ claims: { userId: 'guest', email: null, roles: [] } })
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({ access_token: jwt({ user_id: userId }), refresh_token: 'r2', expires_in: 300 }), { status: 200 })))
    return completeLogin('?code=c&state=s')
  }

  it('ramène l’invité devenu joueur au résultat de sa partie', async () => {
    await expect(comeBack('guest', '/games/g1/result')).resolves.toBe('/games/g1/result')
  })

  it('un autre compte n’a pas joué cette partie : l’Accueil ; un sujet, lui, reste ouvert à tous', async () => {
    await expect(comeBack('u2', '/games/g1/result')).resolves.toBe('/')
    await expect(comeBack('u2', '/topics/t1')).resolves.toBe('/topics/t1')
  })
})

describe('départ vers la session', () => {
  it('garde la dernière action affichée jusqu’à ce que la page parte', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    const pendingSignIn = { signInId: 's1', actions: ['TERMS' as const], termsVersion: '2026-11-15' }
    useSessionStore.setState({ pendingSignIn })
    await admit({ status: 'GRANTED', userId: 'u1', email: 'zoe@example.test', signInId: null, actions: [], termsVersion: null })
    expect(assign).toHaveBeenCalledTimes(1)
    expect(useSessionStore.getState().pendingSignIn).toEqual(pendingSignIn)
    window.dispatchEvent(new Event('pagehide'))
    expect(useSessionStore.getState().pendingSignIn).toBeNull()
  })
})
