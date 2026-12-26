import { useRef, type ReactNode } from 'react'
import { FLOATING_WITHOUT_NAV, FloatingSlot } from './floating-slot'
import { cn } from '../lib/cn'
import { setStyleVar } from '../lib/style-var'
import { headerEdge } from './morphing-header'
import { useBannerPresence, useGlobalBanner } from '../primitives/banner'

export type ScreenProps = {
  /**
   * `Banner` (connexion, partie en cours, ouvrir dans l'app) : tout en haut, au-dessus du header qu'elle pousse vers le
   * bas. Elle remonte sous la barre d'état et porte elle-même la safe area haute.
   */
  banner?: ReactNode
  header?: ReactNode
  /** Barre fixe au-dessus de la bottom nav : action, ligne du joueur, etc. */
  bottomBar?: ReactNode
  bottomNav?: ReactNode
  /** `FloatingButton` : en bas à droite, au-dessus de la barre basse ou à la hauteur de la bottom nav, même absente. */
  floating?: ReactNode
  /**
   * Pied d'action d'un parcours sans navigation (connexion : Continuer) : sous le contenu, il porte lui-même la safe
   * area. Contrairement à `bottomNav`, il ne passe jamais en rail en largeur « regular » (2026-11-20).
   */
  footer?: ReactNode
  /** Sheets et overlays, rendus dans l'écran. */
  overlay?: ReactNode
  className?: string
  children: ReactNode
}

/**
 * Structure d'un écran mobile : header, contenu scrollable, barre basse facultative, bottom nav.
 * Les safe areas viennent de `--jo-safe-top` et `--jo-safe-bottom`, à 0 par défaut.
 */
export function Screen({ banner: own, header, bottomBar, bottomNav, floating, footer, overlay, className, children }: ScreenProps) {
  const global = useGlobalBanner()
  const banner = useBannerPresence(global ?? own)
  const head = useRef<HTMLDivElement>(null)
  const main = useRef<HTMLElement>(null)
  return (
    // Largeur « regular » (cadre web paysage, `jo-regular`, 2026-11-16) : la bottom nav passe en rail à gauche du contenu
    // (`flex-row-reverse` : l'ordre du DOM reste contenu puis navigation). Les overlays couvrent les deux.
    <div data-jo-screen className={cn('relative flex h-full flex-col overflow-hidden bg-jo-bg text-jo-text', bottomNav && 'jo-regular:flex-row-reverse', className)}>
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
      {/* Porte `--jo-header-edge` (écrit ici) et `--jo-tabs-dock` (écrit par `StickyBar`) : sœur de `main`, une écriture
          n'invalide que l'en-tête, jamais le contenu qui défile. */}
      <div ref={head} data-jo-screen-header className={cn('relative z-[11] flex-none', !banner && 'pt-[var(--jo-safe-top,0px)]')}>
        {banner && <div className="pointer-events-auto relative z-30 bg-jo-bg">{banner}</div>}
        {header}
        {header && <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-jo-border" style={{ opacity: 'calc(var(--jo-header-edge, 0) * (1 - var(--jo-tabs-dock, 0)))' }} />}
      </div>
      <main ref={main} onScroll={(event) => {
        setStyleVar(head.current, '--jo-header-edge', String(headerEdge(event.currentTarget)))
      }} className={cn('jo-no-scrollbar min-h-0 flex-1 overflow-y-auto', !bottomNav && !bottomBar && !footer && 'pb-[var(--jo-safe-bottom,0px)]', floating && (!bottomNav && !bottomBar && !footer ? 'pb-[calc(var(--jo-safe-bottom,0px)+161px)] jo-regular:pb-[calc(var(--jo-safe-bottom,0px)+80px)]' : 'pb-20'))}>
        {children}
      </main>
      <div className="relative z-10 h-0 flex-none">
        <FloatingSlot className={cn('right-4', !bottomNav && !bottomBar && !footer ? FLOATING_WITHOUT_NAV : 'bottom-4')}>{floating}</FloatingSlot>
      </div>
      {/* Sans bottom nav, la barre basse porte la safe area : ses boutons ne passent jamais sous l'indicateur d'accueil.
          Filet haut `border` permanent (2026-11-19), défilement ou non. */}
      {bottomBar && (
        <div className={cn('jo-bottom-bar relative flex-none', !bottomNav && !footer && 'pb-[var(--jo-safe-bottom,0px)]')}>
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-jo-border" />
          {bottomBar}
        </div>
      )}
      {footer}
      </div>
      {bottomNav}
      {overlay}
    </div>
  )
}
