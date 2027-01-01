import { CategoryIcon } from '../atoms/category-icon'
import { cn } from '../lib/cn'
import { categoryColor, tint } from '../lib/tokens'
import type { CategoryCode } from '../tokens.generated'

export type TopicChipProps = {
  topic: string
  category: CategoryCode
  /** Précision après le sujet, derrière un point médian (« 7 manches »). */
  detail?: string
  /** Posée sur une image ou une carte : fond `glass`, sans filet, comme la pastille de mode du matchmaking. */
  glass?: boolean
  className?: string
}

/** Le sujet d'un duel, partout le même : la pastille d'un univers sur `joutio.com`, son icône teintée puis le nom. */
export function TopicChip({ topic, category, detail, glass = false, className }: TopicChipProps) {
  return (
    <span className={cn('jo-type-callout inline-flex min-h-11 max-w-full items-center gap-2 rounded-jo-full py-1.5 pr-4 pl-1.5 font-semibold text-jo-text', glass ? 'bg-jo-glass' : 'border border-jo-border bg-jo-surface', className)}>
      <span className="grid size-8 flex-none place-items-center rounded-jo-full" style={{ backgroundColor: tint(categoryColor(category)), color: `color-mix(in oklab, ${categoryColor(category)} 70%, var(--jo-text))` }}>
        <CategoryIcon category={category} size={18} weight="fill" />
      </span>
      <span className="truncate">{detail ? `${topic} · ${detail}` : topic}</span>
    </span>
  )
}
