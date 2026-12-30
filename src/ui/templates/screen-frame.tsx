import type { CSSProperties, ReactNode } from 'react'
import { cn } from '../lib/cn'

export type ScreenFrameProps = {
  bottomNav?: ReactNode
  /** Sheets et overlays, rendus dans l'écran. */
  overlay?: ReactNode
  className?: string
  style?: CSSProperties
  children: ReactNode
}

/**
 * Cadre commun de `Screen` et `ParallaxScreen` : une colonne, la bottom nav et les overlays. En largeur « regular »
 * (cadre web paysage, `jo-regular`, 2026-11-16), la bottom nav passe en rail à gauche du contenu (`flex-row-reverse` :
 * l'ordre du DOM reste contenu puis navigation).
 */
export function ScreenFrame({ bottomNav, overlay, className, style, children }: ScreenFrameProps) {
  return (
    <div data-jo-screen className={cn('relative flex h-full flex-col overflow-hidden bg-jo-bg text-jo-text', bottomNav && 'jo-regular:flex-row-reverse', className)} style={style}>
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">{children}</div>
      {bottomNav}
      {overlay}
    </div>
  )
}

/**
 * Barre fixe sous le contenu, filet haut permanent (2026-11-19). Sans bottom nav, elle porte la safe area et 16 px de
 * plus : le dernier bouton reste à 24 px au-dessus d'elle, à portée de pouce. Le contenu donne ses marges
 * (`BottomActions` pour des actions).
 */
export function BottomBar({ safeArea, children }: { safeArea: boolean; children: ReactNode }) {
  return (
    <div className={cn('jo-glass relative flex-none', safeArea && 'pb-[calc(var(--jo-safe-bottom,0px)+16px)]')}>
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-jo-border" />
      {children}
    </div>
  )
}

/** Actions d'une `BottomBar` : gouttière de l'écran, 8 px au-dessus, au-dessous et entre elles. */
export function BottomActions({ children }: { children: ReactNode }) {
  return <div className="grid grid-cols-1 gap-2 px-4 py-2">{children}</div>
}
