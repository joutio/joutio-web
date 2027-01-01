import { DiceFiveIcon } from '@phosphor-icons/react'
import { cn } from '../lib/cn'
import { categoryColor } from '../lib/tokens'
import type { CategoryCode } from '../tokens.generated'

const UNIVERSES: readonly CategoryCode[] = ['HISTORY', 'SCIENCE', 'MUSIC', 'SPORTS']

/** Visuel du sujet au hasard : quatre univers et un dé. Même place et même taille qu'un `TopicVisual`. */
export function RandomTopicVisual({ className, iconSize = 22 }: { className?: string; iconSize?: number }) {
  return (
    <span aria-hidden className={cn('relative grid size-11 flex-none grid-cols-2 overflow-hidden rounded-jo-md text-jo-on-accent', className)}>
      {UNIVERSES.map((universe) => (
        <span key={universe} style={{ backgroundColor: categoryColor(universe) }} />
      ))}
      <DiceFiveIcon size={iconSize} weight="fill" className="absolute inset-0 m-auto" />
    </span>
  )
}
