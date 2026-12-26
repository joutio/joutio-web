import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useParallaxScrollReset } from './parallax-screen'

export type TabsScrollPage<T extends string> = {
  value: T
  content: ReactNode
}

export type TabsScrollViewProps<T extends string> = {
  pages: readonly TabsScrollPage<T>[]
  /** Onglet affiché, partagé avec `Segmented`. */
  value: T
  /** Page atteinte au balayage ; les onglets la changent eux-mêmes. */
  onChange: (value: T) => void
  /** Position fractionnaire pendant le défilement, pour un indicateur qui suit le doigt (`PageDots`). */
  onPosition?: (position: number) => void
  /** Chaque page occupe au moins la hauteur du parent, pour y centrer un état vide. */
  fill?: boolean
  /** Prend la hauteur imposée par le parent : les pages s'y ajustent, sans défilement vertical. */
  contained?: boolean
  className?: string
}

/** Contenu d'onglets à balayer, porté du lab : suit l'onglet choisi, et le met à jour au balayage. */
export function TabsScrollView<T extends string>({ pages, value, onChange, onPosition, fill = false, contained = false, className }: TabsScrollViewProps<T>) {
  const scroller = useRef<HTMLDivElement>(null)
  /** Page visée par un scroll programmé : les pages traversées ne changent pas l'onglet. */
  const target = useRef<number | null>(null)
  /**
   * Page signalée par le balayage lui-même : l'écran la renvoie en `value`, mais le défilement y est déjà (ou l'aimant
   * natif l'y amène). Relancer un `scrollTo` animé pendant que le doigt ou l'inertie travaillent les faisait se battre :
   * saccades au toucher sur téléphone (2026-11-13), invisibles à la molette sur ordinateur.
   */
  const swiped = useRef<number | null>(null)
  const mounted = useRef(false)
  const resetScroll = useParallaxScrollReset()
  const index = Math.max(0, pages.findIndex((page) => page.value === value))

  useEffect(() => {
    const element = scroller.current
    if (!element) return
    if (swiped.current === index) {
      swiped.current = null
      return
    }
    swiped.current = null
    const left = index * element.clientWidth
    if (Math.abs(element.scrollLeft - left) < 2) return
    const instant = !mounted.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches
    target.current = instant ? null : index
    element.scrollTo({ left, behavior: instant ? 'auto' : 'smooth' })
  }, [index])

  useEffect(() => {
    mounted.current = true
  }, [])

  useLayoutEffect(() => {
    if (mounted.current) resetScroll?.()
  }, [index, resetScroll])

  // Hors `contained`, la hauteur suit la page affichée : une page courte ne garde pas celle de la plus longue.
  useLayoutEffect(() => {
    const element = scroller.current
    const page = element?.children[index]
    if (contained || !element || !(page instanceof HTMLElement)) return
    const parent = element.parentElement
    const update = () => {
      // Sans hauteur, la page reprend sa taille naturelle : une page longue ne reste pas la référence.
      if (fill) Object.assign(element.style, { height: '', paddingBottom: '', marginBottom: '' })
      if (!fill || !parent) {
        element.style.height = `${page.offsetHeight}px`
        return
      }
      const style = getComputedStyle(parent)
      const top = Number.parseFloat(style.paddingTop) || 0
      const bottom = Number.parseFloat(style.paddingBottom) || 0
      // Sous un grand titre, la barre collée au-dessus des pages occupe aussi l'écran : seul le titre reste à défiler.
      const docked = parent.dataset.joMorph !== undefined && element.previousElementSibling instanceof HTMLElement ? element.previousElementSibling.offsetHeight : 0
      const room = parent.clientHeight - top - docked
      if (page.offsetHeight > room - bottom) {
        element.style.height = `${page.offsetHeight}px`
        return
      }
      // Page courte : la zone balayable descend jusqu'en bas, marge du parent (place du bouton flottant) comprise, sans
      // déplacer le contenu ni créer de défilement.
      Object.assign(element.style, { height: `${room}px`, paddingBottom: `${bottom}px`, marginBottom: `-${bottom}px` })
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(page)
    if (fill && parent) observer.observe(parent)
    return () => observer.disconnect()
  }, [index, fill, contained])

  const onScroll = () => {
    const element = scroller.current
    if (!element) return
    onPosition?.(element.scrollLeft / element.clientWidth)
    const current = Math.round(element.scrollLeft / element.clientWidth)
    if (target.current !== null) {
      if (current === target.current && Math.abs(element.scrollLeft - current * element.clientWidth) < 2) target.current = null
      return
    }
    const page = pages[current]
    if (page && page.value !== value) {
      swiped.current = current
      onChange(page.value)
    }
  }

  // `contain` : les pages prennent la largeur donnée, jamais celle de leur contenu. `overflow-y-hidden` : l'axe
  // vertical ne défile pas.
  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className={cn('jo-no-scrollbar flex snap-x snap-mandatory overflow-x-auto', contained ? 'items-stretch' : 'shrink-0 grow items-start', 'overflow-y-hidden overscroll-x-contain [contain:inline-size] [-webkit-overflow-scrolling:touch]', className)}
    >
      {pages.map((page, pageIndex) => (
        <section key={page.value} aria-hidden={pageIndex !== index} inert={pageIndex !== index} className={cn('w-full flex-none snap-start snap-always', fill && 'grid min-h-full', contained && 'min-h-0')}>
          {page.content}
        </section>
      ))}
    </div>
  )
}
