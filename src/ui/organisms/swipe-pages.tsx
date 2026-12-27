import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'

export type SwipePage<T extends string> = {
  value: T
  content: ReactNode
}

export type SwipePagesProps<T extends string> = {
  pages: readonly SwipePage<T>[]
  value: T
  /** Page atteinte au balayage. */
  onChange: (value: T) => void
  /** Position fractionnaire pendant le défilement, pour un indicateur qui suit le doigt (`PageDots`). */
  onPosition?: (position: number) => void
  className?: string
}

/**
 * Pages à balayer qui ne sont pas des onglets (manches des Détails du duel, rang et maîtrise, séquence de déblocages,
 * file de signalements) : défilement horizontal natif aimanté, à la hauteur imposée par le parent. Les onglets, eux, se rendent avec `TabPanel`.
 */
export function SwipePages<T extends string>({ pages, value, onChange, onPosition, className }: SwipePagesProps<T>) {
  const scroller = useRef<HTMLDivElement>(null)
  /** Page visée par un scroll programmé : les pages traversées ne changent pas la page. */
  const target = useRef<number | null>(null)
  /**
   * Page signalée par le balayage lui-même : l'écran la renvoie en `value`, mais le défilement y est déjà. Relancer un
   * `scrollTo` animé pendant que le doigt ou l'inertie travaillent les ferait se battre.
   */
  const swiped = useRef<number | null>(null)
  const mounted = useRef(false)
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

  // `contain` : les pages prennent la largeur donnée, jamais celle de leur contenu.
  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      className={cn('jo-no-scrollbar flex snap-x snap-mandatory items-stretch overflow-x-auto overflow-y-hidden overscroll-x-contain [contain:inline-size] [-webkit-overflow-scrolling:touch]', className)}
    >
      {pages.map((page, pageIndex) => (
        <section key={page.value} aria-hidden={pageIndex !== index} inert={pageIndex !== index} className="min-h-0 w-full flex-none snap-start snap-always">
          {page.content}
        </section>
      ))}
    </div>
  )
}
