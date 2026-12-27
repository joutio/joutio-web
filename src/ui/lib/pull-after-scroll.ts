/** Au-delà de cette part de la hauteur, ou de cette vitesse (px/ms), lâcher la feuille la ferme : les seuils de Vaul. */
const CLOSE_RATIO = 0.25
const CLOSE_VELOCITY = 0.4

/**
 * Suite d'un geste que le navigateur a pris pour faire défiler le contenu d'une feuille. Il annule alors le pointeur
 * (`pointercancel`) et Vaul ne voit plus rien : arrivé en haut, le doigt continuait de tirer une feuille immobile. Les
 * événements tactiles, eux, continuent : la feuille suit le doigt à partir du haut du contenu, puis se ferme ou revient.
 */
export function pullAfterScroll(scroller: HTMLElement, close: () => void): () => void {
  const sheet = scroller.closest<HTMLElement>('[data-vaul-drawer]')
  if (!sheet) return () => {}
  let taken = false
  let from: number | null = null
  let pulled = 0
  let last = { y: 0, time: 0 }
  let velocity = 0

  const move = (offset: number) => {
    pulled = offset
    sheet.style.transition = offset > 0 ? 'none' : ''
    sheet.style.transform = `translate3d(0, ${offset}px, 0)`
  }
  const onStart = () => {
    taken = false
    from = null
    pulled = 0
    velocity = 0
  }
  const onCancel = (event: PointerEvent) => {
    const target = event.target as Element
    taken = event.pointerType === 'touch' && !target.closest('[data-vaul-no-drag]')
  }
  const onMove = (event: TouchEvent) => {
    const touch = event.touches[0]
    if (!taken || !touch || event.touches.length > 1) return
    velocity = (touch.clientY - last.y) / Math.max(1, event.timeStamp - last.time)
    last = { y: touch.clientY, time: event.timeStamp }
    if (scroller.scrollTop > 0) {
      from = null
      if (pulled > 0) move(0)
      return
    }
    from ??= touch.clientY
    const offset = Math.max(0, touch.clientY - from)
    if (offset > 0 || pulled > 0) move(offset)
  }
  const onEnd = () => {
    if (pulled === 0) return
    if (velocity > CLOSE_VELOCITY || pulled > sheet.offsetHeight * CLOSE_RATIO) close()
    else move(0)
    pulled = 0
  }

  const passive = { passive: true }
  scroller.addEventListener('touchstart', onStart, passive)
  scroller.addEventListener('pointercancel', onCancel)
  scroller.addEventListener('touchmove', onMove, passive)
  scroller.addEventListener('touchend', onEnd)
  scroller.addEventListener('touchcancel', onEnd)
  return () => {
    scroller.removeEventListener('touchstart', onStart)
    scroller.removeEventListener('pointercancel', onCancel)
    scroller.removeEventListener('touchmove', onMove)
    scroller.removeEventListener('touchend', onEnd)
    scroller.removeEventListener('touchcancel', onEnd)
  }
}
