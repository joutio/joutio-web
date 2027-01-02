import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'

/**
 * Sans bottom nav ni barre basse, le bouton flottant reste à la hauteur qu'il aurait au-dessus de la nav (80 px et son
 * filet, puis 16 px) : même place sur tous les écrans. En largeur « regular », la nav est un rail et ne prend rien en bas.
 */
export const FLOATING_WITHOUT_NAV = 'bottom-[calc(var(--jo-safe-bottom,0px)+97px)] jo-regular:bottom-[calc(var(--jo-safe-bottom,0px)+16px)]'

/** Au-dessus de la bottom nav, dont l'éclair et sa bordure dépassent : 16 px les séparent. */
export const FLOATING_ABOVE_ACTION = 'bottom-[calc(var(--jo-nav-overlap)+var(--jo-nav-rise)+16px)] jo-regular:bottom-4'

/**
 * Emplacement flottant d'un écran. Il garde ce qu'il montrait le temps de la sortie : entrée et sortie sont animées
 * (`jo-float-in`, `jo-float-out`).
 */
export function FloatingSlot({ className, children }: { className?: string; children: ReactNode }) {
  const [last, setLast] = useState<ReactNode>(null)
  const open = Boolean(children)

  useEffect(() => {
    if (children) setLast(children)
  }, [children])

  if (!open && !last) return null
  return (
    <div
      className={cn('absolute origin-bottom-right', open ? 'jo-float-in' : 'jo-float-out', className)}
      onAnimationEnd={(event) => {
        if (!open && event.target === event.currentTarget) setLast(null)
      }}
    >
      {open ? children : last}
    </div>
  )
}
