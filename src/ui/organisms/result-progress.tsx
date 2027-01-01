import { useState } from 'react'
import { MasteryRing, type MasteryRingProps } from '../atoms/mastery-ring'
import { PageDots } from '../atoms/page-dots'
import { cn } from '../lib/cn'
import { useHeight } from '../lib/use-height'
import { EloSummary, type EloSummaryProps } from '../molecules/elo-summary'
import { SwipePages } from './swipe-pages'

export type ResultPage = 'rank' | 'mastery'

export type ResultProgressProps = {
  rank: Omit<EloSummaryProps, 'compact' | 'className'>
  mastery: Omit<MasteryRingProps, 'size' | 'className'>
  startPage?: ResultPage
  className?: string
}

/** Anneau : la place qui reste sous son titre (interligne et écart compris), dans ces bornes. */
const RING = { title: 38, min: 72, max: 148 } as const

/**
 * Ce que le duel a fait gagner ou perdre : le rang, puis la maîtrise du sujet, toujours une page chacun à balayer,
 * quelle que soit la taille de l'écran. Le rang est centré ; la maîtrise commence à la même hauteur, pour que les deux
 * titres ne bougent pas au balayage. Prend la hauteur du rang, sans vide autour ; si le parent la réduit, l'Elo passe en
 * petit.
 */
export function ResultProgress({ rank, mastery, startPage = 'rank', className }: ResultProgressProps) {
  const [page, setPage] = useState<ResultPage>(startPage)
  const [position, setPosition] = useState(startPage === 'rank' ? 0 : 1)
  const [zone, height] = useHeight()
  const [rankBlock, rankHeight] = useHeight()
  // Le rang en grand, invisible : sa hauteur est celle qu'on demande, et dit si elle est accordée.
  const [probe, wanted] = useHeight()
  const top = Math.max(0, Math.round((height - rankHeight) / 2))
  const ring = Math.min(RING.max, Math.max(RING.min, height - top - RING.title))
  return (
    <div className={cn('relative flex min-h-0 shrink flex-col gap-6', className)}>
      <div aria-hidden className="pointer-events-none invisible absolute inset-x-0 top-0 h-0 overflow-hidden">
        <div ref={probe}><EloSummary {...rank} /></div>
      </div>
      <div ref={zone} className="min-h-0 shrink" style={{ height: wanted }}>
        <SwipePages
          className="h-full"
          value={page}
          onChange={setPage}
          onPosition={setPosition}
          pages={[
            { value: 'rank', content: <div style={{ paddingTop: top }}><div ref={rankBlock}><EloSummary {...rank} compact={height < wanted} /></div></div> },
            { value: 'mastery', content: <div className="h-full overflow-hidden px-2" style={{ paddingTop: top }}>{height > 0 && rankHeight > 0 && <MasteryRing {...mastery} size={ring} />}</div> },
          ]}
        />
      </div>
      <PageDots count={2} index={page === 'rank' ? 0 : 1} position={position} />
    </div>
  )
}
