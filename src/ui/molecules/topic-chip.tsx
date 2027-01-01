import { useState } from 'react'
import { CategoryIcon } from '../atoms/category-icon'
import { OfficialBadge } from '../atoms/premium-badge'
import { cn } from '../lib/cn'
import { categoryColor, tint } from '../lib/tokens'
import type { CategoryCode } from '../tokens.generated'

export type TopicChipProps = {
  topic: string
  category: CategoryCode
  /** Pictogramme du sujet, dans un disque. Absent ou en échec : l'icône de l'univers. */
  pictogram?: string
  /** Sujet de l'équipe : `OfficialBadge` après le nom, toujours visible. */
  official?: boolean
  /** Précision après le sujet, derrière un point médian (« 7 manches »). */
  detail?: string
  /** Posée sur une image ou une carte : fond `glass`, sans filet, comme la pastille de mode du matchmaking. */
  glass?: boolean
  className?: string
}

/** Le sujet, tel que les écrans d'un duel le passent à `TopicChip`. */
export type TopicChipVisual = Pick<TopicChipProps, 'pictogram' | 'official'>

/** Le sujet d'un duel, partout le même : la pastille d'un univers sur `joutio.com`, son picto ou son icône teintée, puis le nom. */
export function TopicChip({ topic, category, pictogram, official = false, detail, glass = false, className }: TopicChipProps) {
  const [failed, setFailed] = useState<string>()
  const picture = pictogram && pictogram !== failed ? pictogram : undefined
  const color = categoryColor(category)
  return (
    <span className={cn('jo-type-callout inline-flex min-h-11 max-w-full min-w-0 items-center gap-2 rounded-jo-full pr-4 font-semibold text-jo-text', glass ? 'bg-jo-glass' : 'border border-jo-border bg-jo-surface', picture ? 'py-1 pl-1' : 'py-1.5 pl-1.5', className)}>
      {picture ? (
        // Un picto a son propre fond : aucune couleur d'univers dessous, elle dépasserait en liseré.
        <span className="size-12 flex-none overflow-hidden rounded-jo-full">
          <img src={picture} alt="" className="size-full scale-115 object-cover" onError={() => setFailed(picture)} />
        </span>
      ) : (
        <span className="grid size-8 flex-none place-items-center rounded-jo-full" style={{ backgroundColor: tint(color), color: `color-mix(in oklab, ${color} 70%, var(--jo-text))` }}>
          <CategoryIcon category={category} size={18} weight="fill" />
        </span>
      )}
      <span className="flex min-w-0 items-center gap-1">
        {/* Le picto donne la hauteur de deux lignes ; l'icône, d'une seule. */}
        <span className={picture ? 'line-clamp-2 min-w-0 text-left leading-5 text-pretty' : 'truncate'}>{topic}</span>
        {official && <OfficialBadge size={16} />}
        {detail && <span className="flex-none">· {detail}</span>}
      </span>
    </span>
  )
}
