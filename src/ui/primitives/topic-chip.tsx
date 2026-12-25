import { CategoryIcon } from '../brand/category-icon'
import { cn } from '../lib/cn'
import { categoryColor } from '../lib/tokens'
import type { CategoryCode } from '../tokens.generated'

export type TopicChipProps = {
  topic: string
  category: CategoryCode
  /** Précision après le sujet, derrière un point médian (« 7 manches »). */
  detail?: string
  className?: string
}

/** Le sujet d'un duel, partout le même : icône d'univers en pastille ronde, puis son nom. */
export function TopicChip({ topic, category, detail, className }: TopicChipProps) {
  return (
    <span className={cn('jo-type-caption inline-flex max-w-full items-center gap-2 rounded-jo-full bg-jo-raised py-1 pr-3 pl-1 font-semibold text-jo-text', className)}>
      <span className="grid size-6 flex-none place-items-center rounded-jo-full text-jo-on-accent" style={{ backgroundColor: categoryColor(category) }}>
        <CategoryIcon category={category} size={12} weight="fill" />
      </span>
      <span className="truncate">{detail ? `${topic} · ${detail}` : topic}</span>
    </span>
  )
}
