import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { allowAttention, callBack } from './attention'

const hide = (hidden: boolean) => {
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(hidden)
  document.dispatchEvent(new Event('visibilitychange'))
}
const shown = vi.fn()
const ask = vi.fn(() => Promise.resolve('granted'))

function browser(permission: string) {
  class Fake {
    static permission = permission
    static requestPermission = ask
    onclick?: () => void
    close = vi.fn()
    constructor(title: string, options: { body: string }) {
      shown(title, options.body, this)
    }
  }
  vi.stubGlobal('Notification', Fake)
}

describe('rappel du joueur', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    document.title = 'Jouer'
    hide(true)
  })
  afterEach(() => {
    hide(false)
    vi.useRealTimers()
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('le titre clignote jusqu’au retour', () => {
    browser('denied')
    callBack({ id: 'n1', text: 'zoe cherche', onOpen: vi.fn() })
    expect(document.title).toBe('zoe cherche')
    vi.advanceTimersByTime(1000)
    expect(document.title).toBe('Jouer')
    vi.advanceTimersByTime(1000)
    expect(document.title).toBe('zoe cherche')
    hide(false)
    vi.advanceTimersByTime(3000)
    expect(document.title).toBe('Jouer')
    expect(shown).not.toHaveBeenCalled()
  })

  it('permis : la notification du navigateur ouvre l’écran', () => {
    browser('granted')
    vi.stubGlobal('focus', vi.fn())
    const onOpen = vi.fn()
    callBack({ id: 'n1', text: 'zoe cherche', onOpen })
    const [title, body, notification] = shown.mock.calls[0] as [string, string, { onclick: () => void }]
    expect([title, body]).toEqual(['Joutio', 'zoe cherche'])
    notification.onclick()
    expect(onOpen).toHaveBeenCalledOnce()
  })

  it('ne demande l’autorisation que si le joueur n’a pas répondu', () => {
    browser('denied')
    allowAttention()
    expect(ask).not.toHaveBeenCalled()
    browser('default')
    allowAttention()
    expect(ask).toHaveBeenCalledOnce()
  })
})
