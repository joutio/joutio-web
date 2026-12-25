import { useEffect, useState, type ReactNode } from 'react'
import { cn } from '../lib/cn'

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
