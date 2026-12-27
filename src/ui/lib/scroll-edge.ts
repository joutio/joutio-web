import { useLayoutEffect, type RefObject } from 'react'
import { setStyleVar } from './style-var'

/** Contenu passé sous le bord à partir duquel le flou est entier, en px (constante d'`expo-backdrop`). */
const COVERAGE = 24
/** Débord du flou sous la barre. */
const TAIL = 24
/**
 * Longueur du fondu. Au-dessus, le voile est plein : le titre de la barre reste lisible sur ce qui défile dessous. Sur
 * mobile, c'est `startOffset = 1 - FADE / hauteur`.
 */
const FADE = 48

const smoothstep = (value: number) => {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

type ScrollEdge = {
  scroller: RefObject<HTMLElement | null>
  blur: RefObject<HTMLElement | null>
  /** Hauteur de la barre sous laquelle le contenu passe. */
  bar: () => number
  /** Contenu passé sous la barre, en px : négatif tant que rien ne la touche. */
  under: (scrollTop: number) => number
  /** Repère de hauteur nulle posé juste avant le bloc collé : lui garde sa place dans le flux. */
  marker?: RefObject<HTMLElement | null>
  block?: RefObject<HTMLElement | null>
}

/**
 * Pilote un `ProgressiveBlur` au défilement : il apparaît quand du contenu passe sous la barre, et s'étend au bloc collé
 * quand celui-ci la rejoint. Écrit sur le flou seul, jamais de rendu React.
 */
export function useScrollEdge({ scroller, blur, bar, under, marker, block }: ScrollEdge) {
  // Sans dépendances : la barre, le bloc collé et le contenu changent avec l'écran.
  useLayoutEffect(() => {
    const area = scroller.current
    const layer = blur.current
    if (!area || !layer) return
    const written: Record<string, string> = {}
    const write = (name: string, value: string) => {
      if (written[name] === value) return
      written[name] = value
      setStyleVar(layer, name, value)
    }
    const update = () => {
      const height = bar()
      const point = marker?.current
      const stuck = point && block?.current ? area.scrollTop - (point.offsetTop - area.offsetTop - height) : -1
      // Collé : le voile couvre aussi le bloc, et déborde dessous à mesure que le contenu passe.
      const progress = stuck >= 0 ? smoothstep(stuck / COVERAGE) : 0
      const extra = stuck >= 0 ? (block?.current?.offsetHeight ?? 0) : 0
      write('--jo-blur-height', `${height + (extra ? extra + TAIL * progress : TAIL)}px`)
      write('--jo-blur-fade', `${FADE}px`)
      write('--jo-blur-reveal', smoothstep(under(area.scrollTop) / COVERAGE).toFixed(3))
    }
    update()
    area.addEventListener('scroll', update, { passive: true })
    const sizes = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(update)
    for (const element of [area, block?.current]) if (element) sizes?.observe(element)
    return () => {
      area.removeEventListener('scroll', update)
      sizes?.disconnect()
    }
  })
}
