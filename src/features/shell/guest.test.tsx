import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useLanguageStore } from '@/lib/i18n'
import { returnTo } from '@/lib/session'
import { GuestTab } from './guest-tab'
import { MemberOnly } from './member-only'
import { TabNav } from './tab-nav'

const { served } = vi.hoisted(() => ({ served: { guest: false, quickMatch: { alerted: false, visible: true, waiting: 2 } } }))

vi.mock('@joutio/client/account', async (original) => ({ ...(await original<typeof import('@joutio/client/account')>()), useSessionScreen: () => ({ data: { guest: served.guest, staff: false } }) }))
vi.mock('@joutio/client/home', async (original) => ({
  ...(await original<typeof import('@joutio/client/home')>()),
  useQuickMatch: () => served.quickMatch,
  useShellScreen: () => ({ data: { challengesBadge: 3 } }),
}))
vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener() {}, removeEventListener() {} }))

function open(path: string) {
  const router = createMemoryRouter(
    [
      { path: '/', element: <TabNav active="home" /> },
      { path: '/social', element: <GuestTab tab="social" onAsk={vi.fn()} /> },
      { element: <MemberOnly reason="play" />, children: [{ path: '/quick-match', element: <p>Jouer ouvert</p> }] },
      { path: '/welcome', element: <p>Compte</p> },
    ],
    { initialEntries: [path] },
  )
  render(<RouterProvider router={router} />)
  return router
}

describe('navigation', () => {
  beforeEach(() => useLanguageStore.setState({ language: 'fr' }))
  afterEach(() => {
    cleanup()
    Object.assign(served, { guest: false, quickMatch: { alerted: false, visible: true, waiting: 2 } })
  })

  it('l’éclair ne clignote que si le joueur a demandé à être prévenu, jamais pour sa seule présence', () => {
    open('/')
    expect(document.querySelector('.jo-ready')).toBeNull()
    cleanup()
    served.quickMatch.alerted = true
    open('/')
    expect(document.querySelector('.jo-ready')).not.toBeNull()
  })

  it('un joueur ouvre Jouer', async () => {
    open('/quick-match')
    expect(await screen.findByText('Jouer ouvert')).toBeTruthy()
  })

  it('un invité y trouve la page du compte, qui le ramènera à Jouer', async () => {
    served.guest = true
    const router = open('/quick-match')
    expect(await screen.findByText('Compte')).toBeTruthy()
    expect(router.state.location.search).toBe('?reason=play')
    expect(returnTo.consume()).toBe('/quick-match')
  })

  it('l’éclair d’un invité lui demande un compte, sans pastille sur Social', async () => {
    served.guest = true
    const router = open('/')
    expect(screen.queryByText('3')).toBeNull()
    fireEvent.click(screen.getAllByRole('button', { name: /^Jouer/ })[0]!)
    expect(await screen.findByText('Compte')).toBeTruthy()
    expect(router.state.location.search).toBe('?reason=play')
  })
})
