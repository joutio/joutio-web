import { CategoryIcon } from '../atoms/category-icon'
import { OfficialBadge } from '../atoms/premium-badge'
import { cn } from '../lib/cn'
import { categoryColor, tint } from '../lib/tokens'
import type { CategoryCode } from '../tokens.generated'

export type TopicChipProps = {
  topic: string
  category: CategoryCode
  /** Sujet de l'équipe : `OfficialBadge` après le nom, toujours visible. */
  official?: boolean
  /** Précision après le sujet, derrière un point médian (« 7 manches »). */
  detail?: string
  /** Posée sur une image ou une carte : fond `glass`, sans filet, comme la pastille de mode du matchmaking. */
  glass?: boolean
  className?: string
}

/** Le sujet d'un duel, partout le même : la pastille d'un univers sur `joutio.com`, l'icône teintée, puis le nom sur deux lignes au plus. */
export function TopicChip({ topic, category, official = false, detail, glass = false, className }: TopicChipProps) {
  const color = categoryColor(category)
  return (
    <span
      className={cn(
        'jo-type-callout inline-flex min-h-11 max-w-full min-w-0 items-center gap-2 rounded-jo-full py-1.5 pr-4 pl-1.5 font-semibold text-jo-text',
        glass ? 'bg-jo-glass' : 'border border-jo-border bg-jo-surface',
        className,
      )}
    >
      <span
        className="grid size-8 flex-none place-items-center rounded-jo-full"
        style={{ backgroundColor: tint(color), color: `color-mix(in oklab, ${color} 70%, var(--jo-text))` }}
      >
        <CategoryIcon category={category} size={18} weight="fill" />
      </span>
      <span className="flex min-w-0 items-center gap-1">
        <span className="line-clamp-2 min-w-0 text-left leading-5 text-pretty">{topic}</span>
        {official && <OfficialBadge size={16} />}
        {detail && <span className="flex-none">· {detail}</span>}
      </span>
    </span>
  )
}
