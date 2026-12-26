import { describe, expect, it, vi } from 'vitest'
import { pullAfterScroll } from './pull-after-scroll'

function setup() {
  const sheet = document.createElement('div')
  sheet.setAttribute('data-vaul-drawer', '')
  Object.defineProperty(sheet, 'offsetHeight', { value: 600 })
  const scroller = document.createElement('div')
  sheet.append(scroller)
  document.body.append(sheet)
  const close = vi.fn()
  pullAfterScroll(scroller, close)

  let time = 0
  const fire = (type: string, extra: object) => {
    const event = new Event(type, { bubbles: true })
    time += 100
    Object.defineProperty(event, 'timeStamp', { value: time })
    scroller.dispatchEvent(Object.assign(event, extra))
  }
  const move = (clientY: number) => fire('touchmove', { touches: [{ clientY }] })
  return { sheet, scroller, close, fire, move }
}

describe('pullAfterScroll', () => {
  it('tire la feuille, puis la ferme, une fois le contenu revenu en haut', () => {
    const { sheet, scroller, close, fire, move } = setup()
    fire('touchstart', {})
    fire('pointercancel', { pointerType: 'touch' })
    scroller.scrollTop = 50
    move(100)
    expect(sheet.style.transform).toBe('')

    scroller.scrollTop = 0
    move(150)
    move(350)
    expect(sheet.style.transform).toBe('translate3d(0, 200px, 0)')

    fire('touchend', {})
    expect(close).toHaveBeenCalledOnce()
  })

  it('revient en place après un tiré court', () => {
    const { sheet, close, fire, move } = setup()
    fire('touchstart', {})
    fire('pointercancel', { pointerType: 'touch' })
    move(100)
    move(120)
    fire('touchend', {})
    expect(sheet.style.transform).toBe('translate3d(0, 0px, 0)')
    expect(close).not.toHaveBeenCalled()
  })

  it('laisse le geste à Vaul tant que le navigateur ne l’a pas pris', () => {
    const { sheet, close, fire, move } = setup()
    fire('touchstart', {})
    move(100)
    move(400)
    fire('touchend', {})
    expect(sheet.style.transform).toBe('')
    expect(close).not.toHaveBeenCalled()
  })
})
