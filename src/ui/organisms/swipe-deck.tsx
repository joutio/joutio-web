import { useDrag } from '@use-gesture/react'
import { useEffect, useState, type ReactNode } from 'react'
import { Skeleton } from '../atoms/skeleton'
import { cn } from '../lib/cn'
import { useFrameScale } from '../lib/frame-scale'

export type SwipeDirection = 'left' | 'right'

export type DeckCard = { key: string; content: ReactNode }

/** `expired` : la carte n'est plus valable, elle s'efface sur place. */
export type DeckExit = { key: string; direction: SwipeDirection | 'expired' }

export type SwipeDeckProps = {
  /** La première est sur le dessus. */
  cards: readonly DeckCard[]
  /** Ce que veut dire chaque côté, montré pendant le geste. */
  labels: Record<SwipeDirection, string>
  /** Carte qui s'en va : posée par l'écran, que le départ vienne d'un geste (`onRelease`) ou d'un bouton. */
  exit?: DeckExit
  /** Carte lâchée assez loin d'un côté. */
  onRelease: (exit: DeckExit) => void
  /** Carte sortie : l'écran la retire. */
  onExited: (exit: DeckExit) => void
  className?: string
}

/** Distance à partir de laquelle une carte lâchée s'en va. */
const RELEASE_DISTANCE = 96

/** Un lancer bref suffit : vitesse (px/ms) et distance à partir desquelles la carte s'en va. */
const FLICK_SPEED = 0.5
const FLICK_DISTANCE = 24

/** Cartes visibles dans la pile. */
const DEPTH = 3

/** Gabarit d'une carte, le même sur tous les écrans : aligné sur les boutons d'un téléphone, réduit seulement quand la place manque. */
const CARD_SIZE = 'max-w-[392px] flex-[0_1_432px]'

/**
 * Pile de cartes à glisser à gauche ou à droite. Le geste double deux boutons de l'écran, jamais l'inverse : la pile ne
 * porte aucune action que le clavier n'atteigne. La pile est centrée dans sa place ; les cartes de dessous avancent avec le
 * geste, et la suivante est déjà posée quand celle du dessus est sortie. Le geste et sa vitesse viennent de `@use-gesture`
 * (un doigt arrêté avant de lâcher n'a plus de vitesse) ; le rendu est celui du lab.
 */
export function SwipeDeck({ cards, labels, exit, onRelease, onExited, className }: SwipeDeckProps) {
  const scale = useFrameScale()
  const [drag, setDrag] = useState<{ key: string; distance: number }>()
  const top = cards[0]
  const leaving = exit && exit.key === top?.key ? exit : undefined
  const distance = drag && drag.key === top?.key ? drag.distance : 0

  // Animations réduites : aucune transition ne se termine, la carte part aussitôt.
  useEffect(() => {
    if (leaving && window.matchMedia('(prefers-reduced-motion: reduce)').matches) onExited(leaving)
  }, [leaving, onExited])

  // L'échelle du cadre web : le pointeur est à celle de l'écran, la pile à celle du cadre.
  const bind = useDrag<unknown>(({ args: [key], movement, velocity, direction, last, canceled, cancel }) => {
    const moved = movement[0] / scale
    if (leaving) return canceled ? undefined : cancel()
    if (!last) return setDrag({ key: key as string, distance: moved })
    setDrag(undefined)
    if (canceled) return
    const flicked = velocity[0] / scale >= FLICK_SPEED && Math.abs(moved) >= FLICK_DISTANCE && direction[0] === Math.sign(moved)
    if (flicked || Math.abs(moved) >= RELEASE_DISTANCE) onRelease({ key: key as string, direction: moved > 0 ? 'right' : 'left' })
  })

  const progress = leaving ? 1 : Math.min(1, Math.abs(distance) / RELEASE_DISTANCE)
  /** Rang d'une carte dans la pile, entre deux pendant le geste. */
  const depthOf = (index: number) => (index === 0 ? 0 : index - progress)
  const transformOf = (index: number) => {
    const depth = Math.min(DEPTH - 1, depthOf(index))
    if (index > 0) return `translateY(${depth * 12}px) scale(${1 - depth * 0.05})`
    if (leaving?.direction === 'expired') return 'scale(0.95)'
    // Hors de la pile, quelle que soit sa largeur : la moitié de celle-ci, puis la carte entière.
    if (leaving) return leaving.direction === 'right' ? 'translateX(calc(50cqw + 100%)) rotate(12deg)' : 'translateX(calc(-50cqw - 100%)) rotate(-12deg)'
    return `translateX(${distance}px) rotate(${distance / 24}deg)`
  }
  const opacityOf = (index: number) => (index === 0 && leaving?.direction === 'expired' ? 0 : Math.min(1, DEPTH - depthOf(index)))
  const shown = (direction: SwipeDirection) => {
    if (leaving) return leaving.direction === direction ? 1 : 0
    return Math.min(1, Math.max(0, (direction === 'right' ? distance : -distance) / RELEASE_DISTANCE))
  }

  return (
    <div className={cn('@container flex flex-col items-center justify-center overflow-x-clip px-4 pt-2 pb-8', className)}>
      <div className={cn('relative min-h-0 w-full', CARD_SIZE)}>
        {cards
          .slice(0, DEPTH + 1)
          .map((card, index) => (
            <div
              key={card.key}
              aria-hidden={index > 0}
              inert={index > 0}
              {...(index === 0 ? bind(card.key) : undefined)}
              onTransitionEnd={(event) => {
                if (index === 0 && leaving && event.target === event.currentTarget && event.propertyName === 'transform') onExited(leaving)
              }}
              // La dernière attend, invisible, d'entrer dans la pile.
              style={{ transform: transformOf(index), opacity: opacityOf(index), zIndex: DEPTH - index }}
              className={cn('absolute inset-0 origin-bottom touch-pan-y select-none', index === 0 && 'cursor-grab active:cursor-grabbing', distance === 0 && 'jo-deck-settle')}
            >
              {card.content}
              {index === 0 &&
                (['left', 'right'] as const).map((direction) => (
                  <span
                    key={direction}
                    aria-hidden
                    style={{ opacity: shown(direction) }}
                    className={cn(
                      'jo-type-title-2 pointer-events-none absolute top-14 rounded-jo-full px-4 py-2',
                      direction === 'right' ? 'left-4 bg-jo-accent text-jo-on-accent' : 'right-4 bg-jo-raised text-jo-text',
                    )}
                  >
                    {labels[direction]}
                  </span>
                ))}
            </div>
          ))}
      </div>
    </div>
  )
}

/** Le gabarit de la pile au chargement : la première carte se pose sans rien déplacer. */
export function SwipeDeckSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('flex flex-col items-center justify-center px-4 pt-2 pb-8', className)}>
      <Skeleton shape="card" className={cn('h-auto min-h-0 w-full', CARD_SIZE)} />
    </div>
  )
}
