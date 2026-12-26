import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { cn } from '../lib/cn'
import { setStyleVar } from '../lib/style-var'
import { tokens } from '../tokens.generated'

/** Délai avant de quitter la recherche quand le champ vide perd le focus : le toucher en cours aboutit d'abord. */
const LEAVE_DELAY = 200

/**
 * Recherche façon `UISearchController` : au focus, l'en-tête et le contenu montent ensemble, en `transform` seulement,
 * de la hauteur qui amène le champ en haut. Une mesure à l'entrée, rien pendant le défilement ; la sortie rend la
 * position de départ.
 */
function useSearchPush(sentinel: RefObject<HTMLDivElement | null>, bar: RefObject<HTMLDivElement | null>, enabled: boolean) {
  useEffect(() => {
    const mark = sentinel.current
    const field = bar.current
    const main = mark?.closest('main')
    const header = mark?.closest('[data-jo-screen]')?.querySelector<HTMLElement>(':scope > div > [data-jo-screen-header]')
    const top = header?.querySelector<HTMLElement>('.jo-morph')
    if (!enabled || !mark || !field || !main || !header || !top) return
    let active = false
    let start = 0
    let leaving = 0
    let settling = 0
    const move = (shift: number) => {
      const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
      for (const element of [top, main]) {
        element.style.transition = still ? '' : 'transform var(--jo-motion-base-duration) var(--jo-motion-base-easing)'
        element.style.transform = shift ? `translateY(${-shift}px)` : ''
      }
    }
    const reset = () => {
      main.style.marginBottom = ''
      delete header.dataset.searching
    }
    const enter = () => {
      clearTimeout(leaving)
      if (active) return
      active = true
      clearTimeout(settling)
      start = main.scrollTop
      // Place du champ sous le haut du contenu : 0 une fois collé.
      const offset = Math.max(0, mark.offsetTop - (Number.parseFloat(getComputedStyle(mark).top) || 0) - main.offsetTop - start)
      const shift = offset + top.offsetHeight
      // Le contenu gagne en bas ce qu'il quitte en haut, et le champ reste à la même hauteur à l'écran s'il défile.
      main.style.marginBottom = `${-shift}px`
      field.style.top = `${offset}px`
      header.dataset.searching = ''
      move(shift)
    }
    const leave = () => {
      clearTimeout(leaving)
      if (!active) return
      active = false
      field.style.top = ''
      main.scrollTop = start
      move(0)
      settling = window.setTimeout(reset, tokens.motion.base.duration)
    }
    const onFocus = (event: Event) => {
      if (event.target instanceof HTMLInputElement && event.target.type === 'search') enter()
    }
    const onBlur = () => {
      clearTimeout(leaving)
      leaving = window.setTimeout(() => {
        const input = field.querySelector<HTMLInputElement>('input[type=search]')
        if (!field.contains(document.activeElement) && !input?.value) leave()
      }, LEAVE_DELAY)
    }
    const onClick = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('[data-jo-search-cancel]')) leave()
    }
    field.addEventListener('focusin', onFocus)
    field.addEventListener('focusout', onBlur)
    field.addEventListener('click', onClick)
    return () => {
      clearTimeout(leaving)
      clearTimeout(settling)
      field.removeEventListener('focusin', onFocus)
      field.removeEventListener('focusout', onBlur)
      field.removeEventListener('click', onClick)
      move(0)
      reset()
    }
  }, [sentinel, bar, enabled])
}

export type StickyBarProps = {
  /**
   * La barre porte un champ de recherche : à sa prise de focus, tout l'écran monte d'un bloc et le champ pousse la barre
   * du haut hors de l'écran ; « Annuler » (ou Échap, ou quitter un champ vide) refait le chemin inverse.
   */
  search?: boolean
  className?: string
  children: ReactNode
}

/**
 * Collée en haut du conteneur qui défile, dès qu'elle l'atteint. Le filet n'apparaît qu'une fois
 * collée. L'ombre couvre le pixel que la réduction du téléphone laisse visible au bord du défilement.
 * À placer hors d'une grille : un élément collé ne quitte pas sa cellule. Sur mobile,
 * `stickyHeaderIndices`.
 */
export function StickyBar({ search = false, className, children }: StickyBarProps) {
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

  useSearchPush(sentinel, bar, search)

  return (
    <>
      <div ref={sentinel} aria-hidden className="jo-sticky-mark relative -mb-px h-px shrink-0" />
      <div ref={bar} data-jo-search={search ? '' : undefined} className={cn('sticky top-0 z-10 bg-jo-bg shadow-[0_-1px_0_var(--jo-bg)]', className)}>{children}<div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-jo-border" style={{ opacity: 'var(--jo-tabs-dock, 0)' }} /></div>
    </>
  )
}
