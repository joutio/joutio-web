import { CircleNotchIcon } from '@phosphor-icons/react'
import { useLayoutEffect, useRef, useState } from 'react'
import { TitleRibbon } from '../atoms/title-ribbon'
import { cn } from '../lib/cn'
import type { TierCode } from '../tokens.generated'
import { ProgressBar } from '../atoms/progress-bar'
import { useT } from '@/lib/i18n'

export type TitleRowProps = {
  tier: TierCode
  title: string
  topic?: string
  progress?: { value: number; label: string }
  worn?: boolean
  locked?: boolean
  onWear?: () => void
  /** Envoi en cours pour ce titre : spinner, ligne inactive. */
  wearing?: boolean
  /** Un autre titre est en cours d'envoi. */
  disabled?: boolean
  last?: boolean
  className?: string
}

/** Toucher la ligne porte/enlève le titre ; le ruban est borné à la ligne et tronqué si nécessaire. */
export function TitleRow({ tier, title, progress, worn = false, locked = false, onWear, wearing = false, disabled = false, last = false, className }: TitleRowProps) {
  const t = useT()
  const container = useRef<HTMLDivElement>(null)
  const [availableWidth, setAvailableWidth] = useState(220)
  useLayoutEffect(() => {
    if (!container.current) return
    const observer = new ResizeObserver(([entry]) => setAvailableWidth(entry?.contentRect.width ?? 220))
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  const interactive = !locked && Boolean(onWear)
  const inactive = disabled || wearing
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-disabled={inactive || undefined}
      aria-busy={wearing || undefined}
      aria-label={locked ? t('ds.titleLocked', { title }) : t(worn ? 'ds.unwear' : 'ds.wear', { title })}
      aria-pressed={interactive ? worn : undefined}
      onClick={interactive && !inactive ? onWear : undefined}
      onKeyDown={(event) => { if (interactive && !inactive && event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); onWear?.() } }}
      className={cn('relative overflow-hidden flex min-h-16 items-center gap-3 px-4 py-2', interactive && 'cursor-pointer hover:bg-jo-hover focus-visible:outline-2 focus-visible:outline-jo-accent', !last && 'border-b border-jo-border', className)}
    >
      <div ref={container} className="grid min-w-0 flex-1 gap-1">
        <TitleRibbon tier={tier} text={title} width={availableWidth} state={locked ? 'locked' : 'earned'} />
        {locked && progress && <ProgressBar value={progress.value} label={progress.label} tone={tier} />}
      </div>
      {wearing && <CircleNotchIcon size={20} className="jo-spin absolute top-2 right-3 text-jo-muted" aria-hidden />}
      {!wearing && worn && <span aria-hidden="true" className="pointer-events-none absolute -right-4 top-3 w-20 rotate-45 bg-jo-correct text-jo-bg text-center jo-type-caption font-semibold">{t('ds.worn')}</span>}
    </div>
  )
}
