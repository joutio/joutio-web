/** Distance avant le point de collage où un relâcher aimante la page (`navigation.md` § Onglets aimantés). */
export const DOCK_WINDOW = 96

/**
 * Onglets aimantés : position où mener une page qui s'arrête à `y`, quand ses onglets se collent à `dock`. Juste avant
 * le collage, la moitié haute de la fenêtre colle, la moitié basse en ressort ; ailleurs, `null` : on ne touche à rien.
 */
export function dockSnap(y: number, dock: number): number | null {
  const lower = Math.max(0, dock - DOCK_WINDOW)
  if (y <= lower + 0.5 || y >= dock - 0.5) return null
  return y - lower >= (dock - lower) / 2 ? dock : lower
}

/** Aimante un défilement quand le doigt (ou la molette) le laisse au repos ; jamais après un défilement par le code. */
export function attachDockSnap(scroller: HTMLElement, dockOf: () => number) {
  let touching = false
  let armed = false
  let timer = 0
  const settle = () => {
    window.clearTimeout(timer)
    if (!armed || touching) return
    timer = window.setTimeout(() => {
      armed = false
      const dock = dockOf()
      const target = dockSnap(scroller.scrollTop, dock)
      if (target === null || scroller.scrollHeight - scroller.clientHeight < dock) return
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      scroller.scrollTo({ top: target, behavior: still ? 'auto' : 'smooth' })
      if (target === dock && typeof navigator.vibrate === 'function') navigator.vibrate(10)
    }, 120)
  }
  const down = () => {
    touching = true
    armed = false
    window.clearTimeout(timer)
  }
  const up = () => {
    touching = false
    armed = true
    settle()
  }
  const wheel = () => {
    armed = true
    settle()
  }
  const events = [
    ['touchstart', down],
    ['touchend', up],
    ['touchcancel', up],
    ['wheel', wheel],
    ['scroll', settle],
  ] as const
  for (const [type, listener] of events) scroller.addEventListener(type, listener, { passive: true })
  return () => {
    window.clearTimeout(timer)
    for (const [type, listener] of events) scroller.removeEventListener(type, listener)
  }
}
