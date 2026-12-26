import { useLayoutEffect, useState, type ReactNode } from 'react'
import { PageDots, TabsScrollView } from '@/ui'

/** Mesures de la mise en page (`resultat.md` § 4) : marges, filet, titre de la maîtrise, points et bornes de l'anneau. */
const PROGRESS = { padding: 32, gap: 20, divider: 1, title: 36, dots: 22, ringStacked: 130, ringMin: 96, ringMax: 170 } as const
/** Écran court : marges et écart des points resserrés, pour que le bloc du rang tienne entier. */
const SHORT_PROGRESS = { padding: 8, dots: 10 } as const

type Page = 'rank' | 'mastery'

/** Hauteur d'un élément, suivie au redimensionnement ; 0 avant la première mesure. */
function useHeight() {
  const [element, ref] = useState<HTMLDivElement | null>(null)
  const [height, setHeight] = useState(0)
  useLayoutEffect(() => {
    if (!element) return
    const update = () => setHeight(element.offsetHeight)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [ref, height] as const
}

const centered = (content: ReactNode) => <div className="grid h-full content-center justify-items-center">{content}</div>

type PagedProps = { compact: boolean; rank: ReactNode; mastery: ReactNode; page: Page; onPage: (page: Page) => void }

function Paged({ compact, rank, mastery, page, onPage }: PagedProps) {
  const [position, setPosition] = useState<number>()
  return (
    <div className={`flex min-h-0 flex-1 flex-col ${compact ? 'gap-1' : 'gap-4'}`}>
      {/* Tout l'espace entre l'en-tête et les actions : le bloc y est centré, les points restent en bas. */}
      <TabsScrollView
        contained
        className="min-h-0 flex-1"
        value={page}
        onChange={onPage}
        onPosition={setPosition}
        pages={[
          { value: 'rank', content: centered(rank) },
          { value: 'mastery', content: centered(mastery) },
        ]}
      />
      <PageDots count={2} index={page === 'rank' ? 0 : 1} position={position} />
    </div>
  )
}

type ResultProgressProps = {
  compact: boolean
  /** Entraînement ou partie annulée : la `Notice`, seule et centrée. */
  notice?: ReactNode
  rank: ReactNode
  /** Maîtrise, avec le diamètre d'anneau que la place laisse. */
  mastery: (size: number) => ReactNode
}

/**
 * Le rang et la maîtrise, selon la place réelle : l'un sous l'autre si les deux tiennent avec un anneau d'au moins
 * 130 px, sinon une page chacun, à balayer. L'anneau prend la place qui reste, de 96 à 170 px.
 */
export function ResultProgress({ compact, notice, rank, mastery }: ResultProgressProps) {
  const [zoneRef, zone] = useHeight()
  const [rankRef, rankHeight] = useHeight()
  const [page, setPage] = useState<Page>('rank')
  const measured = zone > 0 && rankHeight > 0
  const room = zone - PROGRESS.padding - rankHeight - 2 * PROGRESS.gap - PROGRESS.divider - PROGRESS.title
  const paged = !measured || room < PROGRESS.ringStacked
  const { padding, dots } = compact ? SHORT_PROGRESS : PROGRESS
  const free = paged ? zone - padding - dots - PROGRESS.title : room
  const size = Math.round(Math.min(PROGRESS.ringMax, Math.max(PROGRESS.ringMin, free)))
  const ranked = (
    <div ref={rankRef} className="w-full flex-none">
      {rank}
    </div>
  )
  return (
    <div ref={zoneRef} className={`flex min-h-0 flex-1 flex-col justify-center gap-5 ${compact ? 'py-1' : 'py-4'}`}>
      {notice ??
        (paged ? (
          <Paged compact={compact} rank={ranked} mastery={measured && mastery(size)} page={page} onPage={setPage} />
        ) : (
          <>
            {ranked}
            <div aria-hidden className="mx-10 h-px flex-none bg-jo-border" />
            {mastery(size)}
          </>
        ))}
    </div>
  )
}
