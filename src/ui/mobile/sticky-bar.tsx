import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { setStyleVar } from '../lib/style-var'

export type StickyBarProps = {
  className?: string
  children: ReactNode
}

/**
 * Collée en haut du conteneur qui défile, dès qu'elle l'atteint. Le filet n'apparaît qu'une fois
 * collée. L'ombre couvre le pixel que la réduction du téléphone laisse visible au bord du défilement.
 * À placer hors d'une grille : un élément collé ne quitte pas sa cellule. Sur mobile,
 * `stickyHeaderIndices`.
 */
export function StickyBar({ className, children }: StickyBarProps) {
  const sentinel = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  // Aucun travail au défilement : le collage est le passage du repère au-dessus du haut du contenu, signalé par le
  // navigateur, qui suit aussi les changements de mise en page.
  useEffect(() => {
    const element = sentinel.current
    const main = element?.closest('main')
    if (!element || !main || typeof IntersectionObserver === 'undefined') return
    // L'en-tête de `Screen`, sœur de `main` : jamais la racine de l'écran, dont dépend tout le contenu qui défile.
    const header = element.closest('[data-jo-screen]')?.querySelector<HTMLElement>(':scope > div > [data-jo-screen-header]')
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1]
        if (!entry?.rootBounds) return
        // Bascule au collage, sans fondu : jamais deux filets, ni d'instant sans filet.
        const dock = entry.intersectionRatio < 1 && entry.boundingClientRect.top < entry.rootBounds.top ? '1' : '0'
        setStyleVar(header, '--jo-tabs-dock', dock)
        setStyleVar(bar.current, '--jo-tabs-dock', dock)
      },
      // Marges : un repère encore sous l'écran, ou à côté, n'est pas un repère passé.
      { root: main, rootMargin: '0px 100000px 100000px', threshold: [0, 1] },
    )
    observer.observe(element)
    return () => {
      observer.disconnect()
      header?.style.removeProperty('--jo-tabs-dock')
    }
  }, [])

  return (
    <>
      <div ref={sentinel} aria-hidden className="jo-sticky-mark relative -mb-px h-px shrink-0" />
      <div ref={bar} className={cn('sticky top-0 z-10 bg-jo-bg shadow-[0_-1px_0_var(--jo-bg)]', className)}>{children}<div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-jo-border" style={{ opacity: 'var(--jo-tabs-dock, 0)' }} /></div>
    </>
  )
}
